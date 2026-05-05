import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { competitors, clubs } from '@judo-comp/db-schema';
import { eq, like, or } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { competitorSchema, clubSchema } from '@judo-comp/shared';

export const competitorRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { search?: string; clubId?: string } }>('/', async (request) => {
    const { search, clubId } = request.query;

    if (clubId) {
      return await db.select().from(competitors).where(eq(competitors.clubId, clubId)).all();
    }
    if (search) {
      return await db.select().from(competitors).where(
        or(
          like(competitors.lastName, `%${search}%`),
          like(competitors.firstName, `%${search}%`),
          like(competitors.licenseNumber, `%${search}%`)
        )
      ).all();
    }
    return await db.select().from(competitors).all();
  });

  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    const comp = await db.select().from(competitors).where(eq(competitors.id, id)).get();
    if (!comp) return reply.status(404).send({ error: 'Competitor not found' });
    return comp;
  });

  fastify.post('/', async (request, reply) => {
    const parsed = competitorSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const id = nanoid();
    const now = new Date().toISOString();

    await db.insert(competitors).values({
      id,
      ...parsed.data,
      clubId: parsed.data.clubId ?? null,
      dateOfBirth: parsed.data.dateOfBirth ?? null,
      weightKg: parsed.data.weightKg ?? null,
      beltRank: parsed.data.beltRank ?? null,
      region: parsed.data.region ?? null,
      licenseNumber: parsed.data.licenseNumber ?? null,
      licenseValidUntil: parsed.data.licenseValidUntil ?? null,
      createdAt: now,
      updatedAt: now,
    });

    return reply.status(201).send({ id, ...parsed.data });
  });

  fastify.post('/bulk', async (request, reply) => {
    const body = request.body as any[];
    if (!Array.isArray(body)) return reply.status(400).send({ error: 'Expected array' });

    const imported: { id: string; name: string }[] = [];
    const errors: { index: number; error: any }[] = [];

    for (let i = 0; i < body.length; i++) {
      const parsed = competitorSchema.safeParse(body[i]);
      if (!parsed.success) {
        errors.push({ index: i, error: parsed.error.flatten() });
        continue;
      }

      const id = nanoid();
      const now = new Date().toISOString();
      await db.insert(competitors).values({
        id,
        ...parsed.data,
        clubId: parsed.data.clubId ?? null,
        dateOfBirth: parsed.data.dateOfBirth ?? null,
        weightKg: parsed.data.weightKg ?? null,
        beltRank: parsed.data.beltRank ?? null,
        region: parsed.data.region ?? null,
        licenseNumber: parsed.data.licenseNumber ?? null,
        licenseValidUntil: parsed.data.licenseValidUntil ?? null,
        createdAt: now,
        updatedAt: now,
      });

      imported.push({ id, name: `${parsed.data.lastName}, ${parsed.data.firstName}` });
    }

    return { imported: imported.length, errorCount: errors.length, results: imported, errors };
  });

  fastify.delete<{ Params: { id: string } }>('/:id', async (request) => {
    const { id } = request.params;
    await db.delete(competitors).where(eq(competitors.id, id));
    return { deleted: true };
  });

  // --- Clubs ---
  fastify.get('/clubs/list', async () => {
    return await db.select().from(clubs).all();
  });

  fastify.post('/clubs', async (request, reply) => {
    const parsed = clubSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const id = nanoid();
    const now = new Date().toISOString();
    await db.insert(clubs).values({
      id,
      ...parsed.data,
      abbreviation: parsed.data.abbreviation ?? null,
      region: parsed.data.region ?? null,
      federationCode: parsed.data.federationCode ?? null,
      headCoachName: parsed.data.headCoachName ?? null,
      contactEmail: parsed.data.contactEmail ?? null,
      createdAt: now,
      updatedAt: now,
    });

    return reply.status(201).send({ id, ...parsed.data });
  });
};
