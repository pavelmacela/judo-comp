import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { categories, competitionRegistrations, competitors } from '@judo-comp/db-schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { categorySchema } from '@judo-comp/shared';

export const categoryRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { competitionId?: string } }>('/', async (request) => {
    const { competitionId } = request.query;
    if (competitionId) {
      return await db.select().from(categories).where(eq(categories.competitionId, competitionId)).all();
    }
    return await db.select().from(categories).all();
  });

  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    const cat = await db.select().from(categories).where(eq(categories.id, id)).get();
    if (!cat) return reply.status(404).send({ error: 'Category not found' });
    return cat;
  });

  fastify.post('/', async (request, reply) => {
    const parsed = categorySchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const id = nanoid();
    const now = new Date().toISOString();

    await db.insert(categories).values({
      id,
      ...parsed.data,
      weightMinKg: parsed.data.weightMinKg ?? null,
      weightMaxKg: parsed.data.weightMaxKg ?? null,
      matchDurationSeconds: parsed.data.matchDurationSeconds ?? null,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    return reply.status(201).send({ id, ...parsed.data });
  });

  fastify.get<{ Params: { id: string } }>('/:id/registrations', async (request) => {
    const { id } = request.params;
    const regs = await db.select({
      registration: competitionRegistrations,
      competitor: competitors,
    })
      .from(competitionRegistrations)
      .leftJoin(competitors, eq(competitionRegistrations.competitorId, competitors.id))
      .where(eq(competitionRegistrations.categoryId, id))
      .all();

    return regs.map(r => ({
      ...r.registration,
      competitor: r.competitor,
    }));
  });

  fastify.post<{ Params: { id: string } }>(
    '/:id/register',
    async (request, reply) => {
      const { id } = request.params;
      const { competitorId, seedNumber } = request.body as any;

      const category = await db.select().from(categories).where(eq(categories.id, id)).get();
      if (!category) return reply.status(404).send({ error: 'Category not found' });

      const existing = await db.select().from(competitionRegistrations)
        .where(and(
          eq(competitionRegistrations.categoryId, id),
          eq(competitionRegistrations.competitorId, competitorId)
        )).get();

      if (existing) return reply.status(409).send({ error: 'Already registered' });

      const regId = nanoid();
      await db.insert(competitionRegistrations).values({
        id: regId,
        competitionId: category.competitionId,
        categoryId: id,
        competitorId,
        seedNumber: seedNumber ?? null,
        registrationStatus: 'registered',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      return reply.status(201).send({ id: regId });
    }
  );
};
