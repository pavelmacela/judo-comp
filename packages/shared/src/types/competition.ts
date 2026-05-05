export type CompetitionStatus =
  | 'draft'
  | 'published'
  | 'registration_open'
  | 'registration_closed'
  | 'in_progress'
  | 'finished'
  | 'cancelled';

export type CompetitionType = 'individual' | 'team' | 'mixed';

export type AgeGroup =
  | 'pre_infantil'
  | 'infantil'
  | 'cadete'
  | 'junior'
  | 'senior'
  | 'veterano';

export type Gender = 'M' | 'F' | 'MIXED';

export type CompetitionSystem =
  | 'ko_system'           // Direct elimination, no repechage (bronzes for losers of semifinals)
  | 'last_8_repechage'    // Only losers in quarterfinals go to repechage
  | 'double_repechage'    // 2 separate repechage brackets (top + bottom half losers)
  | 'complete_repechage'  // Every loser of those who lost to medalists gets repechage
  | 'round_robin'         // All vs all (pool)
  | 'pool_to_elimination' // Group phase + elimination
  | 'best_of_three';      // For 2 competitors: first to 2 wins

export type SeedingMethod =
  | 'ijf_8'      // 8 players seeded using IJF World Ranking List
  | 'ijf_4'      // 4 players seeded using IJF World Ranking List
  | 'national'   // National ranking
  | 'manual'     // Manual seeding
  | 'none';      // Random / no seeding

export type SmallNumbers2 = 'best_of_three' | 'one_final';
export type SmallNumbers3 = 'round_robin';
export type SmallNumbers4 = 'round_robin' | 'semis_bronze_final';
export type SmallNumbers5 = 'round_robin' | 'pool_2_3';

export type TatamiStatus = 'inactive' | 'active' | 'paused' | 'finished';

export type RegistrationStatus =
  | 'registered'
  | 'confirmed'
  | 'weighed_in'
  | 'weight_failed'
  | 'disqualified'
  | 'withdrawn'
  | 'no_show';

export type UserRole =
  | 'admin'
  | 'central_desk'
  | 'tatami_operator'
  | 'scoreboard'
  | 'weigh_in'
  | 'coach'
  | 'referee'
  | 'viewer';

export interface Competition {
  id: string;
  name: string;
  dateStart: string;
  dateEnd: string | null;
  locationName: string | null;
  locationCity: string | null;
  locationCountry: string | null;
  status: CompetitionStatus;
  competitionType: CompetitionType;
  rulesVersion: string;
  matchDurationSeconds: number;
  goldenScoreEnabled: boolean;
  goldenScoreMaxSeconds: number | null;
  maxShidoBeforeHansoku: number;
  wazaariToIppon: number;
}

export interface Category {
  id: string;
  competitionId: string;
  name: string;
  ageGroup: AgeGroup;
  sex: Gender;
  weightMinKg: number | null;
  weightMaxKg: number | null;
  competitionSystem: CompetitionSystem;
  seedingMethod: SeedingMethod;
  smallNumbers2?: SmallNumbers2;
  smallNumbers3?: SmallNumbers3;
  smallNumbers4?: SmallNumbers4;
  smallNumbers5?: SmallNumbers5;
  matchDurationSeconds: number | null;
  bronzeMatchEnabled: boolean;
  repechageEnabled: boolean;
  status: 'pending' | 'seeded' | 'in_progress' | 'finished';
}

export interface Tatami {
  id: string;
  competitionId: string;
  tatamiNumber: number;
  name: string | null;
  status: TatamiStatus;
  currentMatchId: string | null;
}
