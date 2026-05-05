export interface BracketSlot {
  id: string;
  categoryId: string;
  matchId: string | null;
  bracketType: 'main' | 'repechage' | 'bronze' | 'consolation' | 'pool';
  roundNumber: number;
  position: number;
  slot1Source: string | null;
  slot2Source: string | null;
  poolGroup: string | null;
}

export interface PoolStanding {
  id: string;
  categoryId: string;
  poolGroup: string;
  competitorId: string;
  matchesPlayed: number;
  wins: number;
  losses: number;
  ipponsScored: number;
  wazaarisScored: number;
  points: number;
  rankInPool: number | null;
  qualified: boolean;
}

export interface Result {
  id: string;
  competitionId: string;
  categoryId: string;
  competitorId: string;
  placement: number;
  medal: 'gold' | 'silver' | 'bronze' | null;
  pointsAwarded: number;
  matchesWon: number;
  matchesLost: number;
}

export interface ClubRanking {
  id: string;
  competitionId: string;
  clubId: string;
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  totalPoints: number;
  rankPosition: number | null;
}
