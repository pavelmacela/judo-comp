import { WebSocket } from 'ws';
import { nanoid } from 'nanoid';
import { wsHub } from './hub.js';
import { scoreboardManager } from '../modules/scoreboard/manager.js';
import { queueManager } from '../modules/scheduling/queue-manager.js';
import type { ClientMessage } from '@judo-comp/shared';

export function handleWebSocketConnection(ws: WebSocket) {
  const clientId = nanoid();
  let authenticated = false;

  ws.on('pong', () => {
    const client = wsHub.getClient(clientId);
    if (client) client.lastPong = Date.now();
  });

  ws.on('message', (data) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(data.toString());
    } catch {
      ws.send(JSON.stringify({ type: 'ERROR', payload: { message: 'Invalid JSON' } }));
      return;
    }

    if (!authenticated && msg.type !== 'AUTH') {
      ws.send(JSON.stringify({ type: 'ERROR', payload: { message: 'Not authenticated' } }));
      return;
    }

    switch (msg.type) {
      case 'AUTH': {
        const { role, tatamiId, token } = msg.payload;
        wsHub.addClient(clientId, ws, role, tatamiId);
        authenticated = true;
        wsHub.sendTo(clientId, {
          type: 'AUTH_OK',
          payload: { sessionId: clientId, serverTime: Date.now() },
        });
        break;
      }

      case 'SUBSCRIBE_TATAMI': {
        const { tatamiId } = msg.payload;
        wsHub.subscribe(clientId, `tatami:${tatamiId}`);
        const snapshot = queueManager.getQueueSnapshot(tatamiId);
        wsHub.sendTo(clientId, {
          type: 'QUEUE_SNAPSHOT',
          payload: snapshot,
        });
        break;
      }

      case 'SCORE_ACTION': {
        scoreboardManager.handleScoreAction(clientId, msg.payload);
        break;
      }

      case 'TIMER_ACTION': {
        scoreboardManager.handleTimerAction(clientId, msg.payload);
        break;
      }

      case 'FIGHT_ACTION': {
        scoreboardManager.handleFightAction(clientId, msg.payload);
        break;
      }

      case 'RESYNC_REQUEST': {
        const { lastServerSeq, tatamiId } = msg.payload;
        const channel = `tatami:${tatamiId}`;
        const missedEvents = wsHub.getEventsAfterSeq(channel, lastServerSeq);
        const currentState = scoreboardManager.getLiveState(tatamiId);
        const queue = queueManager.getQueueForTatami(tatamiId);

        wsHub.sendTo(clientId, {
          type: 'RESYNC_RESPONSE',
          payload: { tatamiId, currentState, queue, missedEvents },
        });
        break;
      }
    }
  });

  ws.on('close', () => {
    wsHub.removeClient(clientId);
  });

  ws.on('error', () => {
    wsHub.removeClient(clientId);
  });
}
