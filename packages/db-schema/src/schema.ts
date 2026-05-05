import { sqliteTable, text, integer, real, uniqueIndex, index } from 'drizzle-orm/sqlite-core';

// --- 1. competitions ---
export const competitions = sqliteTable('competitions', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  dateStart: text('date_start').notNull(),
  dateEnd: text('date_end'),
  locationName: text('location_name'),
  locationCity: text('location_city'),
  locationCountry: text('location_country'),
  locationAddress: text('location_address'),
  status: text('status').notNull().default('draft'),
  competitionType: text('competition_type').notNull().default('individual'),
  rulesVersion: text('rules_version').notNull().default('IJF-2024'),
  matchDurationSeconds: integer('match_duration_seconds').notNull().default(240),
  goldenScoreEnabled: integer('golden_score_enabled', { mode: 'boolean' }).notNull().default(true),
  goldenScoreMaxSeconds: integer('golden_score_max_seconds'),
  maxShidoBeforeHansoku: integer('max_shido_before_hansoku').notNull().default(3),
  wazaariToIppon: integer('wazaari_to_ippon').notNull().default(2),
  notes: text('notes'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_competitions_status').on(table.status),
  index('idx_competitions_date').on(table.dateStart),
]);

// --- 2. clubs ---
export const clubs = sqliteTable('clubs', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  abbreviation: text('abbreviation'),
  logoUrl: text('logo_url'),
  region: text('region'),
  country: text('country').notNull().default('ES'),
  federationCode: text('federation_code'),
  headCoachName: text('head_coach_name'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_clubs_name').on(table.name),
  index('idx_clubs_country_region').on(table.country, table.region),
]);

// --- 3. competitors ---
export const competitors = sqliteTable('competitors', {
  id: text('id').primaryKey(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  dateOfBirth: text('date_of_birth'),
  sex: text('sex').notNull(),
  weightKg: real('weight_kg'),
  beltRank: text('belt_rank'),
  clubId: text('club_id').references(() => clubs.id),
  region: text('region'),
  country: text('country').notNull().default('ES'),
  licenseNumber: text('license_number'),
  licenseValidUntil: text('license_valid_until'),
  photoUrl: text('photo_url'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_competitors_club').on(table.clubId),
  index('idx_competitors_name').on(table.lastName, table.firstName),
  index('idx_competitors_license').on(table.licenseNumber),
]);

// --- 4. categories ---
export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  ageGroup: text('age_group').notNull(),
  sex: text('sex').notNull(),
  weightMinKg: real('weight_min_kg'),
  weightMaxKg: real('weight_max_kg'),
  competitionSystem: text('competition_system').notNull().default('last_8_repechage'),
  isTeamCompetition: integer('is_team_competition', { mode: 'boolean' }).notNull().default(false),
  teamWeightSlots: text('team_weight_slots'),
  matchDurationSeconds: integer('match_duration_seconds'),
  bronzeMatchEnabled: integer('bronze_match_enabled', { mode: 'boolean' }).notNull().default(true),
  repechageEnabled: integer('repechage_enabled', { mode: 'boolean' }).notNull().default(true),
  maxCompetitors: integer('max_competitors'),
  seedingMethod: text('seeding_method').default('none'),
  smallNumbers2: text('small_numbers_2').default('one_final'),
  smallNumbers3: text('small_numbers_3').default('round_robin'),
  smallNumbers4: text('small_numbers_4').default('semis_bronze_final'),
  smallNumbers5: text('small_numbers_5').default('pool_2_3'),
  seedMethod: text('seed_method').default('random'),
  status: text('status').notNull().default('pending'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_categories_competition').on(table.competitionId),
  index('idx_categories_age_sex').on(table.ageGroup, table.sex),
  index('idx_categories_status').on(table.status),
]);

// --- 5. competition_registrations ---
export const competitionRegistrations = sqliteTable('competition_registrations', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  categoryId: text('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
  competitorId: text('competitor_id').notNull().references(() => competitors.id, { onDelete: 'cascade' }),
  seedNumber: integer('seed_number'),
  weighInKg: real('weigh_in_kg'),
  weighInAt: text('weigh_in_at'),
  registrationStatus: text('registration_status').notNull().default('registered'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_registrations_unique').on(table.categoryId, table.competitorId),
  index('idx_registrations_competition').on(table.competitionId),
  index('idx_registrations_category').on(table.categoryId),
  index('idx_registrations_competitor').on(table.competitorId),
]);

// --- 6. tatamis ---
export const tatamis = sqliteTable('tatamis', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  tatamiNumber: integer('tatami_number').notNull(),
  name: text('name'),
  status: text('status').notNull().default('inactive'),
  currentMatchId: text('current_match_id'),
  operatorUserId: text('operator_user_id'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_tatamis_unique').on(table.competitionId, table.tatamiNumber),
  index('idx_tatamis_competition').on(table.competitionId),
]);

// --- 7. matches ---
export const matches = sqliteTable('matches', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  categoryId: text('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
  tatamiId: text('tatami_id').references(() => tatamis.id),
  bracketRound: integer('bracket_round'),
  bracketPosition: integer('bracket_position'),
  bracketType: text('bracket_type').notNull().default('main'),
  poolGroup: text('pool_group'),
  poolRoundNumber: integer('pool_round_number'),
  winnerToMatchId: text('winner_to_match_id'),
  winnerToSlot: integer('winner_to_slot'),
  loserToMatchId: text('loser_to_match_id'),
  loserToSlot: integer('loser_to_slot'),
  tatamiOrder: integer('tatami_order'),
  estimatedStartTime: text('estimated_start_time'),
  competitor1Id: text('competitor1_id').references(() => competitors.id),
  competitor2Id: text('competitor2_id').references(() => competitors.id),
  status: text('status').notNull().default('pending'),
  winnerId: text('winner_id').references(() => competitors.id),
  winMethod: text('win_method'),
  finalScoreC1Wazaari: integer('final_score_c1_wazaari').notNull().default(0),
  finalScoreC1Shido: integer('final_score_c1_shido').notNull().default(0),
  finalScoreC2Wazaari: integer('final_score_c2_wazaari').notNull().default(0),
  finalScoreC2Shido: integer('final_score_c2_shido').notNull().default(0),
  durationSeconds: real('duration_seconds'),
  goldenScoreUsed: integer('golden_score_used', { mode: 'boolean' }).notNull().default(false),
  goldenScoreDurationSeconds: real('golden_score_duration_seconds'),
  startedAt: text('started_at'),
  finishedAt: text('finished_at'),
  teamMatchId: text('team_match_id'),
  teamMatchOrder: integer('team_match_order'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_matches_competition').on(table.competitionId),
  index('idx_matches_category').on(table.categoryId),
  index('idx_matches_tatami').on(table.tatamiId),
  index('idx_matches_tatami_order').on(table.tatamiId, table.tatamiOrder),
  index('idx_matches_status').on(table.status),
  index('idx_matches_bracket').on(table.categoryId, table.bracketType, table.bracketRound, table.bracketPosition),
  index('idx_matches_team_match').on(table.teamMatchId),
]);

// --- 8. match_live_state ---
export const matchLiveState = sqliteTable('match_live_state', {
  matchId: text('match_id').primaryKey().references(() => matches.id, { onDelete: 'cascade' }),
  clockRunning: integer('clock_running', { mode: 'boolean' }).notNull().default(false),
  elapsedMs: integer('elapsed_ms').notNull().default(0),
  clockStartedAt: integer('clock_started_at'),
  period: text('period').notNull().default('regular'),
  c1Ippon: integer('c1_ippon').notNull().default(0),
  c1Wazaari: integer('c1_wazaari').notNull().default(0),
  c1Shido: integer('c1_shido').notNull().default(0),
  c1HansokuMake: integer('c1_hansoku_make', { mode: 'boolean' }).notNull().default(false),
  c1MedicalCount: integer('c1_medical_count').notNull().default(0),
  c2Ippon: integer('c2_ippon').notNull().default(0),
  c2Wazaari: integer('c2_wazaari').notNull().default(0),
  c2Shido: integer('c2_shido').notNull().default(0),
  c2HansokuMake: integer('c2_hansoku_make', { mode: 'boolean' }).notNull().default(false),
  c2MedicalCount: integer('c2_medical_count').notNull().default(0),
  osaekomiActive: integer('osaekomi_active', { mode: 'boolean' }).notNull().default(false),
  osaekomiCompetitor: text('osaekomi_competitor'),
  osaekomiStartedAt: integer('osaekomi_started_at'),
  osaekomiElapsedMs: integer('osaekomi_elapsed_ms').notNull().default(0),
  lastAction: text('last_action'),
  lastActionAt: integer('last_action_at'),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
});

// --- 9. match_score_events ---
export const matchScoreEvents = sqliteTable('match_score_events', {
  id: text('id').primaryKey(),
  matchId: text('match_id').notNull().references(() => matches.id, { onDelete: 'cascade' }),
  eventType: text('event_type').notNull(),
  competitor: text('competitor'),
  value: integer('value'),
  clockTimeMs: integer('clock_time_ms').notNull(),
  notes: text('notes'),
  createdBy: text('created_by'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_score_events_match').on(table.matchId),
  index('idx_score_events_time').on(table.matchId, table.clockTimeMs),
]);

// --- 10. tatami_queue ---
export const tatamiQueue = sqliteTable('tatami_queue', {
  id: text('id').primaryKey(),
  tatamiId: text('tatami_id').notNull().references(() => tatamis.id, { onDelete: 'cascade' }),
  matchId: text('match_id').notNull().references(() => matches.id, { onDelete: 'cascade' }),
  queuePosition: integer('queue_position').notNull(),
  called: integer('called', { mode: 'boolean' }).notNull().default(false),
  calledAt: text('called_at'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_queue_tatami_position').on(table.tatamiId, table.queuePosition),
  uniqueIndex('idx_queue_tatami_match').on(table.tatamiId, table.matchId),
  index('idx_queue_tatami').on(table.tatamiId),
]);

// --- 11. bracket_slots ---
export const bracketSlots = sqliteTable('bracket_slots', {
  id: text('id').primaryKey(),
  categoryId: text('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
  matchId: text('match_id').references(() => matches.id),
  bracketType: text('bracket_type').notNull().default('main'),
  roundNumber: integer('round_number').notNull(),
  position: integer('position').notNull(),
  slot1Source: text('slot1_source'),
  slot2Source: text('slot2_source'),
  poolGroup: text('pool_group'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_bracket_slots_unique').on(table.categoryId, table.bracketType, table.roundNumber, table.position),
  index('idx_bracket_slots_category').on(table.categoryId),
  index('idx_bracket_slots_match').on(table.matchId),
]);

// --- 12. pool_standings ---
export const poolStandings = sqliteTable('pool_standings', {
  id: text('id').primaryKey(),
  categoryId: text('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
  poolGroup: text('pool_group').notNull(),
  competitorId: text('competitor_id').notNull().references(() => competitors.id, { onDelete: 'cascade' }),
  matchesPlayed: integer('matches_played').notNull().default(0),
  wins: integer('wins').notNull().default(0),
  losses: integer('losses').notNull().default(0),
  ipponsScored: integer('ippons_scored').notNull().default(0),
  wazaarisScored: integer('wazaaris_scored').notNull().default(0),
  points: integer('points').notNull().default(0),
  rankInPool: integer('rank_in_pool'),
  qualified: integer('qualified', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_pool_standings_unique').on(table.categoryId, table.poolGroup, table.competitorId),
  index('idx_pool_standings_category').on(table.categoryId, table.poolGroup),
]);

// --- 13. results ---
export const results = sqliteTable('results', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  categoryId: text('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
  competitorId: text('competitor_id').notNull().references(() => competitors.id, { onDelete: 'cascade' }),
  placement: integer('placement').notNull(),
  medal: text('medal'),
  pointsAwarded: real('points_awarded').notNull().default(0),
  matchesWon: integer('matches_won').notNull().default(0),
  matchesLost: integer('matches_lost').notNull().default(0),
  notes: text('notes'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_results_unique').on(table.categoryId, table.competitorId),
  index('idx_results_competition').on(table.competitionId),
  index('idx_results_placement').on(table.categoryId, table.placement),
]);

// --- 14. club_rankings ---
export const clubRankings = sqliteTable('club_rankings', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  clubId: text('club_id').notNull().references(() => clubs.id, { onDelete: 'cascade' }),
  goldCount: integer('gold_count').notNull().default(0),
  silverCount: integer('silver_count').notNull().default(0),
  bronzeCount: integer('bronze_count').notNull().default(0),
  totalPoints: real('total_points').notNull().default(0),
  rankPosition: integer('rank_position'),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_club_rankings_unique').on(table.competitionId, table.clubId),
  index('idx_club_rankings_rank').on(table.competitionId, table.rankPosition),
]);

// --- 15. users ---
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull(),
  email: text('email'),
  role: text('role').notNull().default('viewer'),
  assignedTatamiId: text('assigned_tatami_id'),
  assignedCompetitionId: text('assigned_competition_id'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  lastLoginAt: text('last_login_at'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_users_role').on(table.role),
]);

// --- 16. user_sessions ---
export const userSessions = sqliteTable('user_sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: text('expires_at').notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_sessions_user').on(table.userId),
]);

// --- 17. audit_logs ---
export const auditLogs = sqliteTable('audit_logs', {
  id: text('id').primaryKey(),
  userId: text('user_id'),
  action: text('action').notNull(),
  tableName: text('table_name').notNull(),
  recordId: text('record_id').notNull(),
  oldValues: text('old_values'),
  newValues: text('new_values'),
  ipAddress: text('ip_address'),
  competitionId: text('competition_id'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_audit_table_record').on(table.tableName, table.recordId),
  index('idx_audit_competition').on(table.competitionId),
  index('idx_audit_created').on(table.createdAt),
]);

// --- 18. backup_snapshots ---
export const backupSnapshots = sqliteTable('backup_snapshots', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id'),
  filename: text('filename').notNull(),
  fileSizeBytes: integer('file_size_bytes'),
  fileHashSha256: text('file_hash_sha256'),
  backupType: text('backup_type').notNull().default('manual'),
  storageLocation: text('storage_location'),
  recordCounts: text('record_counts'),
  notes: text('notes'),
  createdBy: text('created_by'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_backups_competition').on(table.competitionId),
  index('idx_backups_created').on(table.createdAt),
]);

// --- 20. referees ---
export const referees = sqliteTable('referees', {
  id: text('id').primaryKey(),
  refereeNumber: text('referee_number').notNull(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  country: text('country').notNull().default('ES'),
  region: text('region'),
  level: text('level'),
  licenseNumber: text('license_number'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_referees_number').on(table.refereeNumber),
  index('idx_referees_name').on(table.lastName, table.firstName),
]);

// --- 21. referee_assignments ---
export const refereeAssignments = sqliteTable('referee_assignments', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  refereeId: text('referee_id').notNull().references(() => referees.id, { onDelete: 'cascade' }),
  tatamiId: text('tatami_id').references(() => tatamis.id, { onDelete: 'set null' }),
  role: text('role').notNull().default('side'),
  assignedAt: text('assigned_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_ref_assign_unique').on(table.competitionId, table.refereeId, table.tatamiId),
  index('idx_ref_assign_competition').on(table.competitionId),
  index('idx_ref_assign_tatami').on(table.tatamiId),
]);

// --- 22. ranking_points ---
export const rankingPoints = sqliteTable('ranking_points', {
  id: text('id').primaryKey(),
  competitorId: text('competitor_id').notNull().references(() => competitors.id, { onDelete: 'cascade' }),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  categoryId: text('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
  placement: integer('placement').notNull(),
  points: real('points').notNull(),
  pointsType: text('points_type').notNull().default('national'),
  competitionDate: text('competition_date').notNull(),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_ranking_competitor').on(table.competitorId),
  index('idx_ranking_competition').on(table.competitionId),
  index('idx_ranking_date').on(table.competitionDate),
]);

// --- 23. accreditations ---
export const accreditations = sqliteTable('accreditations', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  personType: text('person_type').notNull(),
  personId: text('person_id').notNull(),
  badgeNumber: text('badge_number').notNull(),
  qrCode: text('qr_code'),
  printed: integer('printed', { mode: 'boolean' }).notNull().default(false),
  printedAt: text('printed_at'),
  validUntil: text('valid_until'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_accred_unique').on(table.competitionId, table.personType, table.personId),
  index('idx_accred_badge').on(table.badgeNumber),
]);

// --- 24. event_archives (save/load events) ---
export const eventArchives = sqliteTable('event_archives', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id'),
  archiveName: text('archive_name').notNull(),
  archiveType: text('archive_type').notNull(),
  filePath: text('file_path').notNull(),
  fileSize: integer('file_size'),
  notes: text('notes'),
  createdBy: text('created_by'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_archives_competition').on(table.competitionId),
  index('idx_archives_created').on(table.createdAt),
]);

// --- 25. teams ---
export const teams = sqliteTable('teams', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  categoryId: text('category_id').references(() => categories.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  abbreviation: text('abbreviation'),
  clubId: text('club_id').references(() => clubs.id, { onDelete: 'set null' }),
  region: text('region'),
  country: text('country').notNull().default('ES'),
  coachName: text('coach_name'),
  contactEmail: text('contact_email'),
  status: text('status').notNull().default('registered'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_teams_competition').on(table.competitionId),
  index('idx_teams_category').on(table.categoryId),
  index('idx_teams_club').on(table.clubId),
]);

// --- 26. team_members (judoka assignments to a team for a given category/weight slot) ---
export const teamMembers = sqliteTable('team_members', {
  id: text('id').primaryKey(),
  teamId: text('team_id').notNull().references(() => teams.id, { onDelete: 'cascade' }),
  competitorId: text('competitor_id').notNull().references(() => competitors.id, { onDelete: 'cascade' }),
  weightSlot: text('weight_slot').notNull(),
  position: integer('position').notNull(),
  isReserve: integer('is_reserve', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_team_member_unique').on(table.teamId, table.competitorId),
  uniqueIndex('idx_team_slot_unique').on(table.teamId, table.weightSlot, table.position),
  index('idx_team_members_team').on(table.teamId),
]);

// --- 27. team_matches (encuentro entre dos equipos = varios combates individuales) ---
export const teamMatches = sqliteTable('team_matches', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  categoryId: text('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
  team1Id: text('team1_id').notNull().references(() => teams.id, { onDelete: 'cascade' }),
  team2Id: text('team2_id').notNull().references(() => teams.id, { onDelete: 'cascade' }),
  tatamiId: text('tatami_id').references(() => tatamis.id, { onDelete: 'set null' }),
  bracketRound: integer('bracket_round'),
  bracketPosition: integer('bracket_position'),
  bracketType: text('bracket_type').notNull().default('main'),
  tatamiOrder: integer('tatami_order'),
  status: text('status').notNull().default('pending'),
  team1Wins: integer('team1_wins').notNull().default(0),
  team2Wins: integer('team2_wins').notNull().default(0),
  winnerTeamId: text('winner_team_id').references(() => teams.id),
  winnerToMatchId: text('winner_to_match_id'),
  winnerToSlot: integer('winner_to_slot'),
  startedAt: text('started_at'),
  finishedAt: text('finished_at'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  index('idx_team_matches_competition').on(table.competitionId),
  index('idx_team_matches_category').on(table.categoryId),
  index('idx_team_matches_tatami').on(table.tatamiId),
]);

// --- 28. competition_staff ---
export const competitionStaff = sqliteTable('competition_staff', {
  id: text('id').primaryKey(),
  competitionId: text('competition_id').notNull().references(() => competitions.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text('role').notNull(),
  assignedTatamiId: text('assigned_tatami_id').references(() => tatamis.id),
  notes: text('notes'),
  createdAt: text('created_at').notNull().$defaultFn(() => new Date().toISOString()),
}, (table) => [
  uniqueIndex('idx_staff_unique').on(table.competitionId, table.userId, table.role),
  index('idx_staff_competition').on(table.competitionId),
]);
