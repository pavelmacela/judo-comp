CREATE TABLE `accreditations` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`person_type` text NOT NULL,
	`person_id` text NOT NULL,
	`badge_number` text NOT NULL,
	`qr_code` text,
	`printed` integer DEFAULT false NOT NULL,
	`printed_at` text,
	`valid_until` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_accred_unique` ON `accreditations` (`competition_id`,`person_type`,`person_id`);--> statement-breakpoint
CREATE INDEX `idx_accred_badge` ON `accreditations` (`badge_number`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`action` text NOT NULL,
	`table_name` text NOT NULL,
	`record_id` text NOT NULL,
	`old_values` text,
	`new_values` text,
	`ip_address` text,
	`competition_id` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_audit_table_record` ON `audit_logs` (`table_name`,`record_id`);--> statement-breakpoint
CREATE INDEX `idx_audit_competition` ON `audit_logs` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_audit_created` ON `audit_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `backup_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text,
	`filename` text NOT NULL,
	`file_size_bytes` integer,
	`file_hash_sha256` text,
	`backup_type` text DEFAULT 'manual' NOT NULL,
	`storage_location` text,
	`record_counts` text,
	`notes` text,
	`created_by` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_backups_competition` ON `backup_snapshots` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_backups_created` ON `backup_snapshots` (`created_at`);--> statement-breakpoint
CREATE TABLE `bracket_slots` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`match_id` text,
	`bracket_type` text DEFAULT 'main' NOT NULL,
	`round_number` integer NOT NULL,
	`position` integer NOT NULL,
	`slot1_source` text,
	`slot2_source` text,
	`pool_group` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_bracket_slots_unique` ON `bracket_slots` (`category_id`,`bracket_type`,`round_number`,`position`);--> statement-breakpoint
CREATE INDEX `idx_bracket_slots_category` ON `bracket_slots` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_bracket_slots_match` ON `bracket_slots` (`match_id`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`name` text NOT NULL,
	`age_group` text NOT NULL,
	`sex` text NOT NULL,
	`weight_min_kg` real,
	`weight_max_kg` real,
	`competition_system` text DEFAULT 'last_8_repechage' NOT NULL,
	`is_team_competition` integer DEFAULT false NOT NULL,
	`team_weight_slots` text,
	`match_duration_seconds` integer,
	`bronze_match_enabled` integer DEFAULT true NOT NULL,
	`repechage_enabled` integer DEFAULT true NOT NULL,
	`max_competitors` integer,
	`seeding_method` text DEFAULT 'none',
	`small_numbers_2` text DEFAULT 'one_final',
	`small_numbers_3` text DEFAULT 'round_robin',
	`small_numbers_4` text DEFAULT 'semis_bronze_final',
	`small_numbers_5` text DEFAULT 'pool_2_3',
	`seed_method` text DEFAULT 'random',
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_categories_competition` ON `categories` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_categories_age_sex` ON `categories` (`age_group`,`sex`);--> statement-breakpoint
CREATE INDEX `idx_categories_status` ON `categories` (`status`);--> statement-breakpoint
CREATE TABLE `club_rankings` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`club_id` text NOT NULL,
	`gold_count` integer DEFAULT 0 NOT NULL,
	`silver_count` integer DEFAULT 0 NOT NULL,
	`bronze_count` integer DEFAULT 0 NOT NULL,
	`total_points` real DEFAULT 0 NOT NULL,
	`rank_position` integer,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_club_rankings_unique` ON `club_rankings` (`competition_id`,`club_id`);--> statement-breakpoint
CREATE INDEX `idx_club_rankings_rank` ON `club_rankings` (`competition_id`,`rank_position`);--> statement-breakpoint
CREATE TABLE `clubs` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`abbreviation` text,
	`logo_url` text,
	`region` text,
	`country` text DEFAULT 'ES' NOT NULL,
	`federation_code` text,
	`head_coach_name` text,
	`contact_email` text,
	`contact_phone` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_clubs_name` ON `clubs` (`name`);--> statement-breakpoint
CREATE INDEX `idx_clubs_country_region` ON `clubs` (`country`,`region`);--> statement-breakpoint
CREATE TABLE `competition_registrations` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`category_id` text NOT NULL,
	`competitor_id` text NOT NULL,
	`seed_number` integer,
	`weigh_in_kg` real,
	`weigh_in_at` text,
	`registration_status` text DEFAULT 'registered' NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`competitor_id`) REFERENCES `competitors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_registrations_unique` ON `competition_registrations` (`category_id`,`competitor_id`);--> statement-breakpoint
CREATE INDEX `idx_registrations_competition` ON `competition_registrations` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_registrations_category` ON `competition_registrations` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_registrations_competitor` ON `competition_registrations` (`competitor_id`);--> statement-breakpoint
CREATE TABLE `competition_staff` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`user_id` text NOT NULL,
	`role` text NOT NULL,
	`assigned_tatami_id` text,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assigned_tatami_id`) REFERENCES `tatamis`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_staff_unique` ON `competition_staff` (`competition_id`,`user_id`,`role`);--> statement-breakpoint
CREATE INDEX `idx_staff_competition` ON `competition_staff` (`competition_id`);--> statement-breakpoint
CREATE TABLE `competitions` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`date_start` text NOT NULL,
	`date_end` text,
	`location_name` text,
	`location_city` text,
	`location_country` text,
	`location_address` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`competition_type` text DEFAULT 'individual' NOT NULL,
	`rules_version` text DEFAULT 'IJF-2024' NOT NULL,
	`match_duration_seconds` integer DEFAULT 240 NOT NULL,
	`golden_score_enabled` integer DEFAULT true NOT NULL,
	`golden_score_max_seconds` integer,
	`max_shido_before_hansoku` integer DEFAULT 3 NOT NULL,
	`wazaari_to_ippon` integer DEFAULT 2 NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_competitions_status` ON `competitions` (`status`);--> statement-breakpoint
CREATE INDEX `idx_competitions_date` ON `competitions` (`date_start`);--> statement-breakpoint
CREATE TABLE `competitors` (
	`id` text PRIMARY KEY NOT NULL,
	`first_name` text NOT NULL,
	`last_name` text NOT NULL,
	`date_of_birth` text,
	`sex` text NOT NULL,
	`weight_kg` real,
	`belt_rank` text,
	`club_id` text,
	`region` text,
	`country` text DEFAULT 'ES' NOT NULL,
	`license_number` text,
	`license_valid_until` text,
	`photo_url` text,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_competitors_club` ON `competitors` (`club_id`);--> statement-breakpoint
CREATE INDEX `idx_competitors_name` ON `competitors` (`last_name`,`first_name`);--> statement-breakpoint
CREATE INDEX `idx_competitors_license` ON `competitors` (`license_number`);--> statement-breakpoint
CREATE TABLE `event_archives` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text,
	`archive_name` text NOT NULL,
	`archive_type` text NOT NULL,
	`file_path` text NOT NULL,
	`file_size` integer,
	`notes` text,
	`created_by` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_archives_competition` ON `event_archives` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_archives_created` ON `event_archives` (`created_at`);--> statement-breakpoint
CREATE TABLE `match_live_state` (
	`match_id` text PRIMARY KEY NOT NULL,
	`clock_running` integer DEFAULT false NOT NULL,
	`elapsed_ms` integer DEFAULT 0 NOT NULL,
	`clock_started_at` integer,
	`period` text DEFAULT 'regular' NOT NULL,
	`c1_ippon` integer DEFAULT 0 NOT NULL,
	`c1_wazaari` integer DEFAULT 0 NOT NULL,
	`c1_shido` integer DEFAULT 0 NOT NULL,
	`c1_hansoku_make` integer DEFAULT false NOT NULL,
	`c1_medical_count` integer DEFAULT 0 NOT NULL,
	`c2_ippon` integer DEFAULT 0 NOT NULL,
	`c2_wazaari` integer DEFAULT 0 NOT NULL,
	`c2_shido` integer DEFAULT 0 NOT NULL,
	`c2_hansoku_make` integer DEFAULT false NOT NULL,
	`c2_medical_count` integer DEFAULT 0 NOT NULL,
	`osaekomi_active` integer DEFAULT false NOT NULL,
	`osaekomi_competitor` text,
	`osaekomi_started_at` integer,
	`osaekomi_elapsed_ms` integer DEFAULT 0 NOT NULL,
	`last_action` text,
	`last_action_at` integer,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `match_score_events` (
	`id` text PRIMARY KEY NOT NULL,
	`match_id` text NOT NULL,
	`event_type` text NOT NULL,
	`competitor` text,
	`value` integer,
	`clock_time_ms` integer NOT NULL,
	`notes` text,
	`created_by` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_score_events_match` ON `match_score_events` (`match_id`);--> statement-breakpoint
CREATE INDEX `idx_score_events_time` ON `match_score_events` (`match_id`,`clock_time_ms`);--> statement-breakpoint
CREATE TABLE `matches` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`category_id` text NOT NULL,
	`tatami_id` text,
	`bracket_round` integer,
	`bracket_position` integer,
	`bracket_type` text DEFAULT 'main' NOT NULL,
	`pool_group` text,
	`pool_round_number` integer,
	`winner_to_match_id` text,
	`winner_to_slot` integer,
	`loser_to_match_id` text,
	`loser_to_slot` integer,
	`tatami_order` integer,
	`estimated_start_time` text,
	`competitor1_id` text,
	`competitor2_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`winner_id` text,
	`win_method` text,
	`final_score_c1_wazaari` integer DEFAULT 0 NOT NULL,
	`final_score_c1_shido` integer DEFAULT 0 NOT NULL,
	`final_score_c2_wazaari` integer DEFAULT 0 NOT NULL,
	`final_score_c2_shido` integer DEFAULT 0 NOT NULL,
	`duration_seconds` real,
	`golden_score_used` integer DEFAULT false NOT NULL,
	`golden_score_duration_seconds` real,
	`started_at` text,
	`finished_at` text,
	`team_match_id` text,
	`team_match_order` integer,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tatami_id`) REFERENCES `tatamis`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`competitor1_id`) REFERENCES `competitors`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`competitor2_id`) REFERENCES `competitors`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`winner_id`) REFERENCES `competitors`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_matches_competition` ON `matches` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_matches_category` ON `matches` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_matches_tatami` ON `matches` (`tatami_id`);--> statement-breakpoint
CREATE INDEX `idx_matches_tatami_order` ON `matches` (`tatami_id`,`tatami_order`);--> statement-breakpoint
CREATE INDEX `idx_matches_status` ON `matches` (`status`);--> statement-breakpoint
CREATE INDEX `idx_matches_bracket` ON `matches` (`category_id`,`bracket_type`,`bracket_round`,`bracket_position`);--> statement-breakpoint
CREATE INDEX `idx_matches_team_match` ON `matches` (`team_match_id`);--> statement-breakpoint
CREATE TABLE `pool_standings` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`pool_group` text NOT NULL,
	`competitor_id` text NOT NULL,
	`matches_played` integer DEFAULT 0 NOT NULL,
	`wins` integer DEFAULT 0 NOT NULL,
	`losses` integer DEFAULT 0 NOT NULL,
	`ippons_scored` integer DEFAULT 0 NOT NULL,
	`wazaaris_scored` integer DEFAULT 0 NOT NULL,
	`points` integer DEFAULT 0 NOT NULL,
	`rank_in_pool` integer,
	`qualified` integer DEFAULT false NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`competitor_id`) REFERENCES `competitors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_pool_standings_unique` ON `pool_standings` (`category_id`,`pool_group`,`competitor_id`);--> statement-breakpoint
CREATE INDEX `idx_pool_standings_category` ON `pool_standings` (`category_id`,`pool_group`);--> statement-breakpoint
CREATE TABLE `ranking_points` (
	`id` text PRIMARY KEY NOT NULL,
	`competitor_id` text NOT NULL,
	`competition_id` text NOT NULL,
	`category_id` text NOT NULL,
	`placement` integer NOT NULL,
	`points` real NOT NULL,
	`points_type` text DEFAULT 'national' NOT NULL,
	`competition_date` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`competitor_id`) REFERENCES `competitors`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_ranking_competitor` ON `ranking_points` (`competitor_id`);--> statement-breakpoint
CREATE INDEX `idx_ranking_competition` ON `ranking_points` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_ranking_date` ON `ranking_points` (`competition_date`);--> statement-breakpoint
CREATE TABLE `referee_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`referee_id` text NOT NULL,
	`tatami_id` text,
	`role` text DEFAULT 'side' NOT NULL,
	`assigned_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`referee_id`) REFERENCES `referees`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tatami_id`) REFERENCES `tatamis`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_ref_assign_unique` ON `referee_assignments` (`competition_id`,`referee_id`,`tatami_id`);--> statement-breakpoint
CREATE INDEX `idx_ref_assign_competition` ON `referee_assignments` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_ref_assign_tatami` ON `referee_assignments` (`tatami_id`);--> statement-breakpoint
CREATE TABLE `referees` (
	`id` text PRIMARY KEY NOT NULL,
	`referee_number` text NOT NULL,
	`first_name` text NOT NULL,
	`last_name` text NOT NULL,
	`country` text DEFAULT 'ES' NOT NULL,
	`region` text,
	`level` text,
	`license_number` text,
	`contact_email` text,
	`contact_phone` text,
	`notes` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_referees_number` ON `referees` (`referee_number`);--> statement-breakpoint
CREATE INDEX `idx_referees_name` ON `referees` (`last_name`,`first_name`);--> statement-breakpoint
CREATE TABLE `results` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`category_id` text NOT NULL,
	`competitor_id` text NOT NULL,
	`placement` integer NOT NULL,
	`medal` text,
	`points_awarded` real DEFAULT 0 NOT NULL,
	`matches_won` integer DEFAULT 0 NOT NULL,
	`matches_lost` integer DEFAULT 0 NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`competitor_id`) REFERENCES `competitors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_results_unique` ON `results` (`category_id`,`competitor_id`);--> statement-breakpoint
CREATE INDEX `idx_results_competition` ON `results` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_results_placement` ON `results` (`category_id`,`placement`);--> statement-breakpoint
CREATE TABLE `tatami_queue` (
	`id` text PRIMARY KEY NOT NULL,
	`tatami_id` text NOT NULL,
	`match_id` text NOT NULL,
	`queue_position` integer NOT NULL,
	`called` integer DEFAULT false NOT NULL,
	`called_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`tatami_id`) REFERENCES `tatamis`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_queue_tatami_position` ON `tatami_queue` (`tatami_id`,`queue_position`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_queue_tatami_match` ON `tatami_queue` (`tatami_id`,`match_id`);--> statement-breakpoint
CREATE INDEX `idx_queue_tatami` ON `tatami_queue` (`tatami_id`);--> statement-breakpoint
CREATE TABLE `tatamis` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`tatami_number` integer NOT NULL,
	`name` text,
	`status` text DEFAULT 'inactive' NOT NULL,
	`current_match_id` text,
	`operator_user_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_tatamis_unique` ON `tatamis` (`competition_id`,`tatami_number`);--> statement-breakpoint
CREATE INDEX `idx_tatamis_competition` ON `tatamis` (`competition_id`);--> statement-breakpoint
CREATE TABLE `team_matches` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`category_id` text NOT NULL,
	`team1_id` text NOT NULL,
	`team2_id` text NOT NULL,
	`tatami_id` text,
	`bracket_round` integer,
	`bracket_position` integer,
	`bracket_type` text DEFAULT 'main' NOT NULL,
	`tatami_order` integer,
	`status` text DEFAULT 'pending' NOT NULL,
	`team1_wins` integer DEFAULT 0 NOT NULL,
	`team2_wins` integer DEFAULT 0 NOT NULL,
	`winner_team_id` text,
	`winner_to_match_id` text,
	`winner_to_slot` integer,
	`started_at` text,
	`finished_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team1_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`team2_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tatami_id`) REFERENCES `tatamis`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`winner_team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_team_matches_competition` ON `team_matches` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_team_matches_category` ON `team_matches` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_team_matches_tatami` ON `team_matches` (`tatami_id`);--> statement-breakpoint
CREATE TABLE `team_members` (
	`id` text PRIMARY KEY NOT NULL,
	`team_id` text NOT NULL,
	`competitor_id` text NOT NULL,
	`weight_slot` text NOT NULL,
	`position` integer NOT NULL,
	`is_reserve` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`competitor_id`) REFERENCES `competitors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_team_member_unique` ON `team_members` (`team_id`,`competitor_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_team_slot_unique` ON `team_members` (`team_id`,`weight_slot`,`position`);--> statement-breakpoint
CREATE INDEX `idx_team_members_team` ON `team_members` (`team_id`);--> statement-breakpoint
CREATE TABLE `teams` (
	`id` text PRIMARY KEY NOT NULL,
	`competition_id` text NOT NULL,
	`category_id` text,
	`name` text NOT NULL,
	`abbreviation` text,
	`club_id` text,
	`region` text,
	`country` text DEFAULT 'ES' NOT NULL,
	`coach_name` text,
	`contact_email` text,
	`status` text DEFAULT 'registered' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_teams_competition` ON `teams` (`competition_id`);--> statement-breakpoint
CREATE INDEX `idx_teams_category` ON `teams` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_teams_club` ON `teams` (`club_id`);--> statement-breakpoint
CREATE TABLE `user_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_sessions_token_hash_unique` ON `user_sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `idx_sessions_user` ON `user_sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`password_hash` text NOT NULL,
	`display_name` text NOT NULL,
	`email` text,
	`role` text DEFAULT 'viewer' NOT NULL,
	`assigned_tatami_id` text,
	`assigned_competition_id` text,
	`is_active` integer DEFAULT true NOT NULL,
	`last_login_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_unique` ON `users` (`username`);--> statement-breakpoint
CREATE INDEX `idx_users_role` ON `users` (`role`);