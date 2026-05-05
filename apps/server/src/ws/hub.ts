import { WebSocket } from 'ws';
import type { WsEnvelope, ServerMessage } from '@judo-comp/shared';
import { HEARTBEAT_INTERVAL_MS, HEARTBEAT_TIMEOUT_MS } from '@judo-comp/shared';

export interface WsClient {
  id: string;
  ws: WebSocket;
  role: 'operator' | 'display' | 'central' | 'referee';
  tatamiId: number | null;
  subscriptions: Set<string>;
  lastPong: number;
  seq: number;
}

export class WsHub {
  private clients = new Map<string, WsClient>();
  private channels = new Map<string, Set<string>>();
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private serverSeq = 0;
  private ringBuffer: Map<string, WsEnvelope[]> = new Map();
  private readonly RING_BUFFER_SIZE = 1000;

  start() {
    this.heartbeatInterval = setInterval(() => this.heartbeat(), HEARTBEAT_INTERVAL_MS);
  }

  stop() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    for (const client of this.clients.values()) {
      client.ws.close();
    }
    this.clients.clear();
    this.channels.clear();
  }

  addClient(id: string, ws: WebSocket, role: WsClient['role'], tatamiId: number | null): WsClient {
    const client: WsClient = {
      id,
      ws,
      role,
      tatamiId,
      subscriptions: new Set(),
      lastPong: Date.now(),
      seq: 0,
    };

    this.clients.set(id, client);

    if (tatamiId !== null) {
      this.subscribe(id, `tatami:${tatamiId}`);
    }
    if (role === 'central') {
      this.subscribe(id, 'global');
      this.subscribe(id, 'admin');
      for (let i = 1; i <= 8; i++) {
        this.subscribe(id, `tatami:${i}`);
      }
    }
    this.subscribe(id, 'global');

    return client;
  }

  removeClient(id: string) {
    const client = this.clients.get(id);
    if (!client) return;

    for (const channel of client.subscriptions) {
      const subs = this.channels.get(channel);
      if (subs) {
        subs.delete(id);
        if (subs.size === 0) this.channels.delete(channel);
      }
    }

    this.clients.delete(id);
  }

  subscribe(clientId: string, channel: string) {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.subscriptions.add(channel);
    if (!this.channels.has(channel)) {
      this.channels.set(channel, new Set());
    }
    this.channels.get(channel)!.add(clientId);
  }

  broadcast(channel: string, message: ServerMessage, tatamiId: number | null = null) {
    const envelope: WsEnvelope = {
      type: message.type,
      seq: ++this.serverSeq,
      ts: Date.now(),
      tatamiId,
      payload: (message as any).payload,
    };

    this.addToRingBuffer(channel, envelope);

    const subscribers = this.channels.get(channel);
    if (!subscribers) return;

    const data = JSON.stringify(envelope);
    for (const clientId of subscribers) {
      const client = this.clients.get(clientId);
      if (client && client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(data);
      }
    }
  }

  sendTo(clientId: string, message: ServerMessage) {
    const client = this.clients.get(clientId);
    if (!client || client.ws.readyState !== WebSocket.OPEN) return;

    const envelope: WsEnvelope = {
      type: message.type,
      seq: ++this.serverSeq,
      ts: Date.now(),
      tatamiId: client.tatamiId,
      payload: (message as any).payload,
    };

    client.ws.send(JSON.stringify(envelope));
  }

  getClient(id: string): WsClient | undefined {
    return this.clients.get(id);
  }

  getClientsByTatami(tatamiId: number): WsClient[] {
    const channel = `tatami:${tatamiId}`;
    const subs = this.channels.get(channel);
    if (!subs) return [];
    return [...subs].map(id => this.clients.get(id)!).filter(Boolean);
  }

  getEventsAfterSeq(channel: string, afterSeq: number): WsEnvelope[] {
    const buffer = this.ringBuffer.get(channel);
    if (!buffer) return [];
    return buffer.filter(e => e.seq > afterSeq);
  }

  get clientCount(): number {
    return this.clients.size;
  }

  private addToRingBuffer(channel: string, envelope: WsEnvelope) {
    if (!this.ringBuffer.has(channel)) {
      this.ringBuffer.set(channel, []);
    }
    const buffer = this.ringBuffer.get(channel)!;
    buffer.push(envelope);
    if (buffer.length > this.RING_BUFFER_SIZE) {
      buffer.shift();
    }
  }

  private heartbeat() {
    const now = Date.now();
    for (const [id, client] of this.clients) {
      if (now - client.lastPong > HEARTBEAT_TIMEOUT_MS) {
        client.ws.terminate();
        this.removeClient(id);
        continue;
      }
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.ping();
      }
    }
  }
}

export const wsHub = new WsHub();
