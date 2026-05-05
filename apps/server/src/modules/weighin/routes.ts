import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { competitionRegistrations, competitors, categories, clubs } from '@judo-comp/db-schema';
import { eq, and } from 'drizzle-orm';

export const weighinRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { competitionId: string; categoryId?: string } }>('/', async (request) => {
    const { competitionId, categoryId } = request.query;

    let regs;
    if (categoryId) {
      regs = await db.select().from(competitionRegistrations)
        .where(and(
          eq(competitionRegistrations.competitionId, competitionId),
          eq(competitionRegistrations.categoryId, categoryId)
        )).all();
    } else {
      regs = await db.select().from(competitionRegistrations)
        .where(eq(competitionRegistrations.competitionId, competitionId)).all();
    }

    return await Promise.all(regs.map(async r => {
      const comp = await db.select().from(competitors).where(eq(competitors.id, r.competitorId)).get();
      const cat = await db.select().from(categories).where(eq(categories.id, r.categoryId)).get();
      const club = comp?.clubId ? await db.select().from(clubs).where(eq(clubs.id, comp.clubId)).get() : null;
      return { ...r, competitor: comp, category: cat, club };
    }));
  });

  fastify.post<{ Body: { registrationId: string; weighInKg: number; passed: boolean } }>(
    '/check',
    async (request, reply) => {
      const { registrationId, weighInKg, passed } = request.body as any;

      const reg = await db.select().from(competitionRegistrations)
        .where(eq(competitionRegistrations.id, registrationId)).get();
      if (!reg) return reply.status(404).send({ error: 'Registration not found' });

      await db.update(competitionRegistrations).set({
        weighInKg,
        weighInAt: new Date().toISOString(),
        registrationStatus: passed ? 'weighed_in' : 'weight_failed',
        updatedAt: new Date().toISOString(),
      }).where(eq(competitionRegistrations.id, registrationId));

      // Validate weight is within category limits
      const cat = await db.select().from(categories).where(eq(categories.id, reg.categoryId)).get();
      let warning: string | null = null;
      if (cat) {
        if (cat.weightMaxKg !== null && weighInKg > cat.weightMaxKg) {
          warning = `Peso ${weighInKg}kg supera maximo de categoria (${cat.weightMaxKg}kg)`;
        } else if (cat.weightMinKg !== null && weighInKg <= cat.weightMinKg) {
          warning = `Peso ${weighInKg}kg por debajo del minimo (${cat.weightMinKg}kg)`;
        }
      }

      return { success: true, warning };
    }
  );

  fastify.post<{ Body: { registrationId: string } }>('/no-show', async (request, reply) => {
    const { registrationId } = request.body as any;
    await db.update(competitionRegistrations).set({
      registrationStatus: 'no_show',
      updatedAt: new Date().toISOString(),
    }).where(eq(competitionRegistrations.id, registrationId));
    return { success: true };
  });
};
