import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { rankingPoints, results, competitors, competitions, categories } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

// IJF-style points table
const POINTS_TABLE: Record<number, number> = {
  1: 1000,   // Gold
  2: 700,    // Silver
  3: 500,    // Bronze
  5: 350,    // 5th place
  7: 200,    // 7th place
};

// Multipliers by competition level
const LEVEL_MULTIPLIERS: Record<string, number> = {
  national: 1.0,
  regional: 0.7,
  local: 0.4,
  international: 1.5,
  continental: 1.2,
  world: 2.0,
};

export const rankingRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { ageGroup?: string; sex?: string; weightClass?: string } }>(
    '/national',
    async (request) => {
      const allPoints = await db.select().from(rankingPoints).all();
      const allCompetitors = await db.select().from(competitors).all();
      const allCategories = await db.select().from(categories).all();

      // Aggregate by competitor
      const totals = new Map<string, number>();
      const lastDate = new Map<string, string>();
      for (const p of allPoints) {
        totals.set(p.competitorId, (totals.get(p.competitorId) || 0) + p.points);
        if (!lastDate.has(p.competitorId) || p.competitionDate > lastDate.get(p.competitorId)!) {
          lastDate.set(p.competitorId, p.competitionDate);
        }
      }

      const ranking = [...totals.entries()]
        .map(([cid, points]) => {
          const c = allCompetitors.find(x => x.id === cid);
          if (!c) return null;
          // Find competitor's most common category
          const cPoints = allPoints.filter(p => p.competitorId === cid);
          const catId = cPoints[cPoints.length - 1]?.categoryId;
          const cat = allCategories.find(c => c.id === catId);
          return {
            competitorId: cid,
            firstName: c.firstName,
            lastName: c.lastName,
            sex: c.sex,
            country: c.country,
            ageGroup: cat?.ageGroup,
            weightMaxKg: cat?.weightMaxKg,
            totalPoints: Math.round(points),
            lastCompetition: lastDate.get(cid),
            competitionsCount: cPoints.length,
          };
        })
        .filter(Boolean)
        .sort((a, b) => (b!.totalPoints - a!.totalPoints));

      return ranking;
    }
  );

  // Calculate and store ranking points from a competition results
  fastify.post<{ Body: { competitionId: string; level?: string } }>(
    '/calculate',
    async (request, reply) => {
      const { competitionId, level } = request.body as any;
      const comp = await db.select().from(competitions).where(eq(competitions.id, competitionId)).get();
      if (!comp) return reply.status(404).send({ error: 'Competition not found' });

      const allResults = await db.select().from(results).where(eq(results.competitionId, competitionId)).all();
      const multiplier = LEVEL_MULTIPLIERS[level || 'national'] || 1;

      // Clear existing
      await db.delete(rankingPoints).where(eq(rankingPoints.competitionId, competitionId));

      let count = 0;
      for (const r of allResults) {
        const basePoints = POINTS_TABLE[r.placement] || 50;
        const finalPoints = basePoints * multiplier;

        await db.insert(rankingPoints).values({
          id: nanoid(),
          competitorId: r.competitorId,
          competitionId,
          categoryId: r.categoryId,
          placement: r.placement,
          points: finalPoints,
          pointsType: level || 'national',
          competitionDate: comp.dateStart,
        });
        count++;
      }

      return { calculated: count, multiplier, level: level || 'national' };
    }
  );

  fastify.get<{ Params: { competitorId: string } }>(
    '/competitor/:competitorId',
    async (request) => {
      const { competitorId } = request.params;
      const points = await db.select().from(rankingPoints)
        .where(eq(rankingPoints.competitorId, competitorId)).all();

      const total = points.reduce((s, p) => s + p.points, 0);
      return { points, total: Math.round(total), competitionsCount: points.length };
    }
  );
};
