import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { competitions, tatamis } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { competitionSchema } from '@judo-comp/shared';

export const competitionRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async () => {
    return await db.select().from(competitions).all();
  });

  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    const comp = await db.select().from(competitions).where(eq(competitions.id, id)).get();
    if (!comp) return reply.status(404).send({ error: 'Competition not found' });
    return comp;
  });

  fastify.post('/', async (request, reply) => {
    const parsed = competitionSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const id = nanoid();
    const now = new Date().toISOString();

    await db.insert(competitions).values({
      id,
      ...parsed.data,
      goldenScoreMaxSeconds: parsed.data.goldenScoreMaxSeconds ?? null,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    });

    return reply.status(201).send({ id, ...parsed.data });
  });

  fastify.put<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    const parsed = competitionSchema.partial().safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    await db.update(competitions)
      .set({ ...parsed.data, updatedAt: new Date().toISOString() })
      .where(eq(competitions.id, id));

    return { id, updated: true };
  });

  fastify.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    await db.delete(competitions).where(eq(competitions.id, id));
    return { deleted: true };
  });

  fastify.post<{ Params: { id: string }; Body: { count: number } }>(
    '/:id/tatamis',
    async (request, reply) => {
      const { id } = request.params;
      const { count } = request.body as { count: number };

      if (!count || count < 1 || count > 8) {
        return reply.status(400).send({ error: 'Count must be 1-8' });
      }

      const created = [];
      for (let i = 1; i <= count; i++) {
        const tatamiId = nanoid();
        await db.insert(tatamis).values({
          id: tatamiId,
          competitionId: id,
          tatamiNumber: i,
          name: `Tatami ${i}`,
          status: 'inactive',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        created.push({ id: tatamiId, tatamiNumber: i });
      }

      return reply.status(201).send(created);
    }
  );

  fastify.get<{ Params: { id: string } }>('/:id/tatamis', async (request) => {
    const { id } = request.params;
    return await db.select().from(tatamis).where(eq(tatamis.competitionId, id)).all();
  });
};
