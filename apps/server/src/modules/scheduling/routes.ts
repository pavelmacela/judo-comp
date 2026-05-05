import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { tatamis, matches, tatamiQueue } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';
import { queueManager } from './queue-manager.js';
import { distributeMatches } from './smart-distributor.js';

export const tatamiRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { competitionId?: string } }>('/', async (request) => {
    const { competitionId } = request.query;
    if (competitionId) {
      return db.select().from(tatamis).where(eq(tatamis.competitionId, competitionId)).all();
    }
    return db.select().from(tatamis).all();
  });

  fastify.get<{ Params: { id: string } }>('/:id/queue', async (request) => {
    const { id } = request.params;
    const tatami = db.select().from(tatamis).where(eq(tatamis.id, id)).get();
    if (!tatami) return { fights: [] };
    return { fights: queueManager.getQueueForTatami(tatami.tatamiNumber) };
  });

  fastify.post<{ Params: { id: string }; Body: { matchId: string; position?: number } }>(
    '/:id/assign',
    async (request, reply) => {
      const { id } = request.params;
      const { matchId, position } = request.body as any;

      try {
        queueManager.assignMatchToTatami(matchId, id, position);
        return { success: true };
      } catch (e: any) {
        return reply.status(400).send({ error: e.message });
      }
    }
  );

  fastify.post<{ Params: { id: string }; Body: { categoryId: string } }>(
    '/:id/assign-category',
    async (request, reply) => {
      const { id } = request.params;
      const { categoryId } = request.body as any;

      try {
        queueManager.assignCategoryToTatami(categoryId, id);
        return { success: true };
      } catch (e: any) {
        return reply.status(400).send({ error: e.message });
      }
    }
  );

  // Smart distribution endpoint
  fastify.post<{ Body: { competitionId: string; minRestSeconds?: number; avgMatchSeconds?: number; transitionSeconds?: number } }>(
    '/smart-distribute',
    async (request, reply) => {
      const { competitionId, minRestSeconds, avgMatchSeconds, transitionSeconds } = request.body as any;
      try {
        const result = await distributeMatches({
          competitionId,
          minRestSeconds: minRestSeconds || 600, // 10 min default
          avgMatchSeconds: avgMatchSeconds || 240,
          transitionSeconds: transitionSeconds || 30,
          preferKeepCategoryTogether: true,
        });
        return result;
      } catch (e: any) {
        return reply.status(400).send({ error: e.message });
      }
    }
  );

  fastify.put<{ Params: { id: string }; Body: { matchIds: string[] } }>(
    '/:id/reorder',
    async (request, reply) => {
      const { id } = request.params;
      const { matchIds } = request.body as any;
      const tatami = db.select().from(tatamis).where(eq(tatamis.id, id)).get();
      if (!tatami) return reply.status(404).send({ error: 'Tatami not found' });

      queueManager.reorderQueue(tatami.tatamiNumber, matchIds);
      return { success: true };
    }
  );
};
