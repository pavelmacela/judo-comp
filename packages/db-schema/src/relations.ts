import { relations } from 'drizzle-orm';
import {
  competitions, clubs, competitors, categories,
  competitionRegistrations, tatamis, matches,
  matchScoreEvents, tatamiQueue, bracketSlots,
  results, clubRankings, users, competitionStaff,
} from './schema.js';

export const competitionsRelations = relations(competitions, ({ many }) => ({
  categories: many(categories),
  tatamis: many(tatamis),
  registrations: many(competitionRegistrations),
  results: many(results),
  clubRankings: many(clubRankings),
  staff: many(competitionStaff),
}));

export const clubsRelations = relations(clubs, ({ many }) => ({
  competitors: many(competitors),
  rankings: many(clubRankings),
}));

export const competitorsRelations = relations(competitors, ({ one, many }) => ({
  club: one(clubs, { fields: [competitors.clubId], references: [clubs.id] }),
  registrations: many(competitionRegistrations),
  results: many(results),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  competition: one(competitions, { fields: [categories.competitionId], references: [competitions.id] }),
  registrations: many(competitionRegistrations),
  matches: many(matches),
  bracketSlots: many(bracketSlots),
  results: many(results),
}));

export const competitionRegistrationsRelations = relations(competitionRegistrations, ({ one }) => ({
  competition: one(competitions, { fields: [competitionRegistrations.competitionId], references: [competitions.id] }),
  category: one(categories, { fields: [competitionRegistrations.categoryId], references: [categories.id] }),
  competitor: one(competitors, { fields: [competitionRegistrations.competitorId], references: [competitors.id] }),
}));

export const tatamisRelations = relations(tatamis, ({ one, many }) => ({
  competition: one(competitions, { fields: [tatamis.competitionId], references: [competitions.id] }),
  matches: many(matches),
  queue: many(tatamiQueue),
}));

export const matchesRelations = relations(matches, ({ one, many }) => ({
  competition: one(competitions, { fields: [matches.competitionId], references: [competitions.id] }),
  category: one(categories, { fields: [matches.categoryId], references: [categories.id] }),
  tatami: one(tatamis, { fields: [matches.tatamiId], references: [tatamis.id] }),
  competitor1: one(competitors, { fields: [matches.competitor1Id], references: [competitors.id], relationName: 'competitor1' }),
  competitor2: one(competitors, { fields: [matches.competitor2Id], references: [competitors.id], relationName: 'competitor2' }),
  winner: one(competitors, { fields: [matches.winnerId], references: [competitors.id], relationName: 'winner' }),
  scoreEvents: many(matchScoreEvents),
}));

export const matchScoreEventsRelations = relations(matchScoreEvents, ({ one }) => ({
  match: one(matches, { fields: [matchScoreEvents.matchId], references: [matches.id] }),
}));

export const tatamiQueueRelations = relations(tatamiQueue, ({ one }) => ({
  tatami: one(tatamis, { fields: [tatamiQueue.tatamiId], references: [tatamis.id] }),
  match: one(matches, { fields: [tatamiQueue.matchId], references: [matches.id] }),
}));

export const bracketSlotsRelations = relations(bracketSlots, ({ one }) => ({
  category: one(categories, { fields: [bracketSlots.categoryId], references: [categories.id] }),
  match: one(matches, { fields: [bracketSlots.matchId], references: [matches.id] }),
}));

export const resultsRelations = relations(results, ({ one }) => ({
  competition: one(competitions, { fields: [results.competitionId], references: [competitions.id] }),
  category: one(categories, { fields: [results.categoryId], references: [categories.id] }),
  competitor: one(competitors, { fields: [results.competitorId], references: [competitors.id] }),
}));

export const clubRankingsRelations = relations(clubRankings, ({ one }) => ({
  competition: one(competitions, { fields: [clubRankings.competitionId], references: [competitions.id] }),
  club: one(clubs, { fields: [clubRankings.clubId], references: [clubs.id] }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(userSessions),
  staff: many(competitionStaff),
}));

import { userSessions } from './schema.js';

export const userSessionsRelations = relations(userSessions, ({ one }) => ({
  user: one(users, { fields: [userSessions.userId], references: [users.id] }),
}));

export const competitionStaffRelations = relations(competitionStaff, ({ one }) => ({
  competition: one(competitions, { fields: [competitionStaff.competitionId], references: [competitions.id] }),
  user: one(users, { fields: [competitionStaff.userId], references: [users.id] }),
  tatami: one(tatamis, { fields: [competitionStaff.assignedTatamiId], references: [tatamis.id] }),
}));
