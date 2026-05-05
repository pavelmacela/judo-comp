import type { ClientMessage, ServerMessage, WsEnvelope } from '@judo-comp/shared';
import { RECONNECT_INITIAL_MS, RECONNECT_MAX_MS } from '@judo-comp/shared';

type MessageHandler = (envelope: WsEnvelope) => void;

export class WsClient {
  private ws: WebSocket | null = null;
  private url: string;
  private handlers = new Map<string, Set<MessageHandler>>();
  private reconnectDelay = RECONNECT_INITIAL_MS;
  private reconnecting = false;
  private seq = 0;
  private lastServerSeq = 0;
  private buffer: ClientMessage[] = [];
  public connected = $state(false);

  constructor(url?: string) {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.url = url || `${protocol}//${location.host}/ws`;
  }

  connect(role: string, tatamiId: number | null, token = 'local') {
    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      this.connected = true;
      this.reconnectDelay = RECONNECT_INITIAL_MS;
      this.send({ type: 'AUTH', payload: { role, tatamiId, token } } as ClientMessage);

      for (const msg of this.buffer) {
        this.send(msg);
      }
      this.buffer = [];
    };

    this.ws.onmessage = (event) => {
      const envelope: WsEnvelope = JSON.parse(event.data);
      this.lastServerSeq = envelope.seq;
      this.dispatch(envelope);
    };

    this.ws.onclose = () => {
      this.connected = false;
      this.scheduleReconnect(role, tatamiId, token);
    };

    this.ws.onerror = () => {
      this.ws?.close();
    };
  }

  send(message: ClientMessage) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      this.buffer.push(message);
    }
  }

  on(type: string, handler: MessageHandler) {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
    return () => this.handlers.get(type)?.delete(handler);
  }

  subscribeTatami(tatamiId: number) {
    this.send({ type: 'SUBSCRIBE_TATAMI', payload: { tatamiId } } as ClientMessage);
  }

  disconnect() {
    this.reconnecting = false;
    this.ws?.close();
  }

  get lastSeq() {
    return this.lastServerSeq;
  }

  private dispatch(envelope: WsEnvelope) {
    const handlers = this.handlers.get(envelope.type);
    if (handlers) {
      for (const handler of handlers) {
        handler(envelope);
      }
    }
    const allHandlers = this.handlers.get('*');
    if (allHandlers) {
      for (const handler of allHandlers) {
        handler(envelope);
      }
    }
  }

  private scheduleReconnect(role: string, tatamiId: number | null, token: string) {
    if (this.reconnecting) return;
    this.reconnecting = true;

    setTimeout(() => {
      this.reconnecting = false;
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, RECONNECT_MAX_MS);
      this.connect(role, tatamiId, token);
    }, this.reconnectDelay + Math.random() * 100);
  }
}
