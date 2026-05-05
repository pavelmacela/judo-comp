export const RULES_VERSIONS = ['IJF-2024', 'RFEJYDA-2024'] as const;

export const MATCH_DURATION_BY_AGE: Record<string, number> = {
  pre_infantil: 120,
  infantil: 180,
  cadete: 240,
  junior: 240,
  senior: 240,
  veterano: 240,
};

export const OSAEKOMI_WAZAARI_SECONDS = 10;
export const OSAEKOMI_IPPON_SECONDS = 20;
export const MAX_WAZAARI_FOR_IPPON = 2;
export const MAX_SHIDO_FOR_HANSOKU = 3;
export const MAX_MEDICAL_PER_FIGHTER = 2;
export const MEDICAL_TIMEOUT_SECONDS = 300;

export const MAX_TATAMIS = 8;

export const TIMER_SYNC_INTERVAL_MS = 5000;
export const HEARTBEAT_INTERVAL_MS = 2000;
export const HEARTBEAT_TIMEOUT_MS = 6000;
export const RECONNECT_INITIAL_MS = 100;
export const RECONNECT_MAX_MS = 5000;
export const AUTO_BACKUP_INTERVAL_MS = 60000;
export const SNAPSHOT_INTERVAL_MS = 30000;
