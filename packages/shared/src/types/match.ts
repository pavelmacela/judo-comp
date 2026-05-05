export type MatchStatus =
  | 'pending'
  | 'called'
  | 'in_progress'
  | 'paused'
  | 'finished'
  | 'cancelled'
  | 'bye';

export type BracketType = 'main' | 'repechage' | 'bronze' | 'consolation' | 'pool';

export type WinMethod =
  | 'ippon'
  | 'waza_ari_awasete_ippon'
  | 'waza_ari'
  | 'decision'
  | 'hansoku_make'
  | 'medical'
  | 'injury'
  | 'disqualification'
  | 'fusen_gachi'
  | 'bye'
  | 'golden_score_ippon'
  | 'golden_score_waza_ari'
  | 'golden_score_decision';

export interface Match {
  id: string;
  competitionId: string;
  categoryId: string;
  tatamiId: string | null;
  bracketRound: number | null;
  bracketPosition: number | null;
  bracketType: BracketType;
  poolGroup: string | null;
  poolRoundNumber: number | null;
  winnerToMatchId: string | null;
  winnerToSlot: 1 | 2 | null;
  loserToMatchId: string | null;
  loserToSlot: 1 | 2 | null;
  tatamiOrder: number | null;
  competitor1Id: string | null;
  competitor2Id: string | null;
  status: MatchStatus;
  winnerId: string | null;
  winMethod: WinMethod | null;
  finalScoreC1Wazaari: number;
  finalScoreC1Shido: number;
  finalScoreC2Wazaari: number;
  finalScoreC2Shido: number;
  durationSeconds: number | null;
  goldenScoreUsed: boolean;
  goldenScoreDurationSeconds: number | null;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface TatamiQueueItem {
  id: string;
  tatamiId: string;
  matchId: string;
  queuePosition: number;
  called: boolean;
  calledAt: string | null;
}
