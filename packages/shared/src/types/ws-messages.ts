import type { FighterColor, MatchLiveState } from './scoring.js';

export interface WsEnvelope {
  type: string;
  seq: number;
  ts: number;
  tatamiId: number | null;
  payload: unknown;
  ack?: number;
}

export interface FightDisplay {
  competitorId: string;
  name: string;
  club: string;
  country: string;
  seed?: number;
}

// --- Client -> Server messages ---

export interface ClientAuth {
  type: 'AUTH';
  payload: {
    role: 'operator' | 'display' | 'central' | 'referee';
    tatamiId: number | null;
    token: string;
  };
}

export interface ClientSubscribeTatami {
  type: 'SUBSCRIBE_TATAMI';
  payload: { tatamiId: number };
}

export interface ClientScoreAction {
  type: 'SCORE_ACTION';
  payload: {
    fightId: string;
    action:
      | 'IPPON'
      | 'WAZAARI'
      | 'SHIDO'
      | 'HANSOKU_MAKE'
      | 'OSAEKOMI_START'
      | 'OSAEKOMI_STOP'
      | 'MEDICAL_START'
      | 'MEDICAL_END'
      | 'UNDO';
    color: FighterColor;
    timerAtMs: number;
  };
}

export interface ClientTimerAction {
  type: 'TIMER_ACTION';
  payload: {
    fightId: string;
    action: 'START' | 'STOP' | 'GOLDEN_SCORE' | 'ADJUST';
    adjustMs?: number;
  };
}

export interface ClientFightAction {
  type: 'FIGHT_ACTION';
  payload: {
    fightId: string;
    action: 'CALL' | 'START' | 'END' | 'CANCEL';
  };
}

export interface ClientResyncRequest {
  type: 'RESYNC_REQUEST';
  payload: {
    lastServerSeq: number;
    tatamiId: number;
  };
}

// --- Server -> Client messages ---

export interface ServerAuthOk {
  type: 'AUTH_OK';
  payload: {
    sessionId: string;
    serverTime: number;
  };
}

export interface ServerQueueSnapshot {
  type: 'QUEUE_SNAPSHOT';
  payload: {
    tatamiId: number;
    fights: QueuedFight[];
    currentFight: QueuedFight | null;
  };
}

export interface ServerQueueUpdate {
  type: 'QUEUE_UPDATE';
  payload: {
    tatamiId: number;
    fights: QueuedFight[];
  };
}

export interface ServerFightStart {
  type: 'FIGHT_START';
  payload: {
    fightId: string;
    categoryId: string;
    categoryName: string;
    round: string;
    durationMs: number;
    white: FightDisplay;
    blue: FightDisplay;
    goldenScore: boolean;
  };
}

export interface ServerFightEnd {
  type: 'FIGHT_END';
  payload: {
    fightId: string;
    winner: FighterColor;
    winnerCompetitorId: string;
    method: string;
    finalState: MatchLiveState;
    durationMs: number;
  };
}

export interface ServerScoreUpdate {
  type: 'SCORE_UPDATE';
  payload: {
    fightId: string;
    state: MatchLiveState;
  };
}

export interface ServerTimerUpdate {
  type: 'TIMER_UPDATE';
  payload: {
    fightId: string;
    running: boolean;
    elapsedMs: number;
    period: 'regular' | 'golden_score';
    serverTime: number;
  };
}

export interface ServerResyncResponse {
  type: 'RESYNC_RESPONSE';
  payload: {
    tatamiId: number;
    currentState: MatchLiveState | null;
    queue: QueuedFight[];
    missedEvents: WsEnvelope[];
  };
}

export interface QueuedFight {
  fightId: string;
  matchId: string;
  orderIndex: number;
  categoryName: string;
  categoryId: string;
  round: string;
  white: FightDisplay | null;
  blue: FightDisplay | null;
  status: 'pending' | 'on_deck' | 'active' | 'completed';
}

export type ClientMessage =
  | ClientAuth
  | ClientSubscribeTatami
  | ClientScoreAction
  | ClientTimerAction
  | ClientFightAction
  | ClientResyncRequest;

export type ServerMessage =
  | ServerAuthOk
  | ServerQueueSnapshot
  | ServerQueueUpdate
  | ServerFightStart
  | ServerFightEnd
  | ServerScoreUpdate
  | ServerTimerUpdate
  | ServerResyncResponse;
