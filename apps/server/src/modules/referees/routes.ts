import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { referees, refereeAssignments, tatamis } from '@judo-comp/db-schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export const refereeRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async () => {
    return await db.select().from(referees).all();
  });

  fastify.post('/', async (request, reply) => {
    const { refereeNumber, firstName, lastName, country, region, level, licenseNumber } = request.body as any;
    if (!refereeNumber || !firstName || !lastName) {
      return reply.status(400).send({ error: 'refereeNumber, firstName y lastName son obligatorios' });
    }

    const id = nanoid();
    await db.insert(referees).values({
      id,
      refereeNumber,
      firstName,
      lastName,
      country: country || 'ES',
      region: region || null,
      level: level || null,
      licenseNumber: licenseNumber || null,
    });

    return reply.status(201).send({ id });
  });

  fastify.delete<{ Params: { id: string } }>('/:id', async (request) => {
    const { id } = request.params;
    await db.delete(referees).where(eq(referees.id, id));
    return { deleted: true };
  });

  // Assignments
  fastify.get<{ Querystring: { competitionId: string } }>(
    '/assignments',
    async (request) => {
      const { competitionId } = request.query;
      const assigns = await db.select().from(refereeAssignments)
        .where(eq(refereeAssignments.competitionId, competitionId)).all();

      return await Promise.all(assigns.map(async a => {
        const ref = await db.select().from(referees).where(eq(referees.id, a.refereeId)).get();
        const tatami = a.tatamiId ? await db.select().from(tatamis).where(eq(tatamis.id, a.tatamiId)).get() : null;
        return { ...a, referee: ref, tatami };
      }));
    }
  );

  fastify.post<{ Body: { competitionId: string; refereeId: string; tatamiId: string | null; role: string } }>(
    '/assignments',
    async (request, reply) => {
      const { competitionId, refereeId, tatamiId, role } = request.body as any;

      const existing = await db.select().from(refereeAssignments)
        .where(and(
          eq(refereeAssignments.competitionId, competitionId),
          eq(refereeAssignments.refereeId, refereeId)
        )).get();

      if (existing) {
        await db.update(refereeAssignments).set({ tatamiId, role }).where(eq(refereeAssignments.id, existing.id));
        return { id: existing.id, updated: true };
      }

      const id = nanoid();
      await db.insert(refereeAssignments).values({ id, competitionId, refereeId, tatamiId, role: role || 'side' });
      return reply.status(201).send({ id });
    }
  );

  fastify.delete<{ Params: { id: string } }>('/assignments/:id', async (request) => {
    const { id } = request.params;
    await db.delete(refereeAssignments).where(eq(refereeAssignments.id, id));
    return { deleted: true };
  });

  // Auto-distribute referees to tatamis (3 per tatami: center + 2 side)
  fastify.post<{ Body: { competitionId: string } }>(
    '/auto-distribute',
    async (request, reply) => {
      const { competitionId } = request.body as any;
      const allRefs = await db.select().from(referees).all();
      const allTatamis = await db.select().from(tatamis)
        .where(eq(tatamis.competitionId, competitionId)).all();

      if (allTatamis.length === 0) return reply.status(400).send({ error: 'Sin tatamis' });
      if (allRefs.length < allTatamis.length * 3) {
        return reply.status(400).send({ error: `Necesitas al menos ${allTatamis.length * 3} arbitros (${allRefs.length} disponibles)` });
      }

      // Clear existing assignments
      await db.delete(refereeAssignments).where(eq(refereeAssignments.competitionId, competitionId));

      // Distribute
      let refIdx = 0;
      for (const tatami of allTatamis) {
        for (let i = 0; i < 3; i++) {
          if (refIdx >= allRefs.length) break;
          await db.insert(refereeAssignments).values({
            id: nanoid(),
            competitionId,
            refereeId: allRefs[refIdx].id,
            tatamiId: tatami.id,
            role: i === 0 ? 'center' : 'side',
          });
          refIdx++;
        }
      }

      return { distributed: refIdx };
    }
  );
};
