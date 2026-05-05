import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { results, matches, categories, competitors, clubs, clubRankings } from '@judo-comp/db-schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export const resultRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { competitionId?: string; categoryId?: string } }>('/', async (request) => {
    const { competitionId, categoryId } = request.query;
    if (categoryId) {
      return db.select().from(results).where(eq(results.categoryId, categoryId)).all();
    }
    if (competitionId) {
      return db.select().from(results).where(eq(results.competitionId, competitionId)).all();
    }
    return db.select().from(results).all();
  });

  fastify.post<{ Body: { categoryId: string } }>('/generate', async (request, reply) => {
    const { categoryId } = request.body as any;

    const category = db.select().from(categories).where(eq(categories.id, categoryId)).get();
    if (!category) return reply.status(404).send({ error: 'Category not found' });

    const categoryMatches = db.select().from(matches)
      .where(eq(matches.categoryId, categoryId))
      .all();

    const allFinished = categoryMatches.every(m => m.status === 'finished' || m.status === 'bye' || m.status === 'cancelled');
    if (!allFinished) {
      return reply.status(400).send({ error: 'Not all matches are finished' });
    }

    // Find final
    const mainMatches = categoryMatches.filter(m => m.bracketType === 'main');
    const maxRound = Math.max(...mainMatches.map(m => m.bracketRound || 0));
    const final = mainMatches.find(m => m.bracketRound === maxRound);

    if (!final || !final.winnerId) {
      return reply.status(400).send({ error: 'No final match result' });
    }

    const placements: { competitorId: string; placement: number; medal: string | null }[] = [];

    // Gold
    placements.push({ competitorId: final.winnerId, placement: 1, medal: 'gold' });

    // Silver (loser of final)
    const silverId = final.competitor1Id === final.winnerId ? final.competitor2Id : final.competitor1Id;
    if (silverId) placements.push({ competitorId: silverId, placement: 2, medal: 'silver' });

    // Bronze (winners of bronze matches, or losers of semis)
    const bronzeMatches = categoryMatches.filter(m => m.bracketType === 'bronze' && m.winnerId);
    for (const bm of bronzeMatches) {
      if (bm.winnerId) placements.push({ competitorId: bm.winnerId, placement: 3, medal: 'bronze' });
    }

    // If no bronze matches, losers of semifinals get bronze
    if (bronzeMatches.length === 0) {
      const semis = mainMatches.filter(m => m.bracketRound === maxRound - 1);
      for (const semi of semis) {
        const loserId = semi.competitor1Id === semi.winnerId ? semi.competitor2Id : semi.competitor1Id;
        if (loserId) placements.push({ competitorId: loserId, placement: 3, medal: 'bronze' });
      }
    }

    // Clear existing results for this category
    db.delete(results).where(eq(results.categoryId, categoryId)).run();

    for (const p of placements) {
      db.insert(results).values({
        id: nanoid(),
        competitionId: category.competitionId,
        categoryId,
        competitorId: p.competitorId,
        placement: p.placement,
        medal: p.medal,
        pointsAwarded: p.placement === 1 ? 10 : p.placement === 2 ? 7 : p.placement === 3 ? 5 : 0,
        createdAt: new Date().toISOString(),
      }).run();
    }

    return { placements };
  });

  fastify.get<{ Querystring: { competitionId: string } }>('/club-rankings', async (request) => {
    const { competitionId } = request.query;
    return db.select().from(clubRankings).where(eq(clubRankings.competitionId, competitionId)).all();
  });

  fastify.post<{ Body: { competitionId: string } }>('/calculate-club-rankings', async (request, reply) => {
    const { competitionId } = request.body as any;

    const allResults = db.select().from(results).where(eq(results.competitionId, competitionId)).all();

    const clubStats = new Map<string, { gold: number; silver: number; bronze: number; points: number }>();

    for (const r of allResults) {
      const comp = db.select().from(competitors).where(eq(competitors.id, r.competitorId)).get();
      if (!comp?.clubId) continue;

      if (!clubStats.has(comp.clubId)) {
        clubStats.set(comp.clubId, { gold: 0, silver: 0, bronze: 0, points: 0 });
      }

      const stats = clubStats.get(comp.clubId)!;
      stats.points += r.pointsAwarded;
      if (r.medal === 'gold') stats.gold++;
      else if (r.medal === 'silver') stats.silver++;
      else if (r.medal === 'bronze') stats.bronze++;
    }

    // Clear and rewrite
    db.delete(clubRankings).where(eq(clubRankings.competitionId, competitionId)).run();

    const ranked = [...clubStats.entries()]
      .sort((a, b) => {
        if (b[1].gold !== a[1].gold) return b[1].gold - a[1].gold;
        if (b[1].silver !== a[1].silver) return b[1].silver - a[1].silver;
        if (b[1].bronze !== a[1].bronze) return b[1].bronze - a[1].bronze;
        return b[1].points - a[1].points;
      });

    for (let i = 0; i < ranked.length; i++) {
      const [clubId, stats] = ranked[i];
      db.insert(clubRankings).values({
        id: nanoid(),
        competitionId,
        clubId,
        goldCount: stats.gold,
        silverCount: stats.silver,
        bronzeCount: stats.bronze,
        totalPoints: stats.points,
        rankPosition: i + 1,
        updatedAt: new Date().toISOString(),
      }).run();
    }

    return { rankings: ranked.length };
  });
};
