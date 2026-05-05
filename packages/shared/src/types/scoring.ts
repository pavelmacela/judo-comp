export type FighterColor = 'white' | 'blue';

export type ScoreEventType =
  | 'ippon'
  | 'wazaari'
  | 'shido'
  | 'hansoku_make'
  | 'osaekomi_start'
  | 'osaekomi_end'
  | 'medical_start'
  | 'medical_end'
  | 'clock_start'
  | 'clock_stop'
  | 'golden_score_start'
  | 'score_cancel'
  | 'undo'
  | 'match_start'
  | 'match_end'
  | 'match_pause'
  | 'match_resume';

export interface MatchLiveState {
  matchId: string;
  clockRunning: boolean;
  elapsedMs: number;
  clockStartedAt: number | null;
  period: 'regular' | 'golden_score';
  c1Ippon: number;
  c1Wazaari: number;
  c1Shido: number;
  c1HansokuMake: boolean;
  c1MedicalCount: number;
  c2Ippon: number;
  c2Wazaari: number;
  c2Shido: number;
  c2HansokuMake: boolean;
  c2MedicalCount: number;
  osaekomiActive: boolean;
  osaekomiCompetitor: FighterColor | null;
  osaekomiStartedAt: number | null;
  osaekomiElapsedMs: number;
  lastAction: string | null;
  lastActionAt: number | null;
}

export interface MatchScoreEvent {
  id: string;
  matchId: string;
  eventType: ScoreEventType;
  competitor: FighterColor | null;
  value: number | null;
  clockTimeMs: number;
  createdBy: string | null;
  createdAt: string;
}

export function createInitialLiveState(matchId: string): MatchLiveState {
  return {
    matchId,
    clockRunning: false,
    elapsedMs: 0,
    clockStartedAt: null,
    period: 'regular',
    c1Ippon: 0,
    c1Wazaari: 0,
    c1Shido: 0,
    c1HansokuMake: false,
    c1MedicalCount: 0,
    c2Ippon: 0,
    c2Wazaari: 0,
    c2Shido: 0,
    c2HansokuMake: false,
    c2MedicalCount: 0,
    osaekomiActive: false,
    osaekomiCompetitor: null,
    osaekomiStartedAt: null,
    osaekomiElapsedMs: 0,
    lastAction: null,
    lastActionAt: null,
  };
}
