import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { auditLogs, users } from '@judo-comp/db-schema';
import { eq, desc } from 'drizzle-orm';

export const auditRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { competitionId?: string; tableName?: string; limit?: number } }>(
    '/',
    async (request) => {
      const { competitionId, tableName, limit = 200 } = request.query;
      let q = db.select().from(auditLogs).$dynamic();
      if (competitionId) q = q.where(eq(auditLogs.competitionId, competitionId));
      if (tableName) q = q.where(eq(auditLogs.tableName, tableName));
      const logs = await q.orderBy(desc(auditLogs.createdAt)).limit(Number(limit)).all();

      return await Promise.all(logs.map(async log => {
        const user = log.userId ? await db.select().from(users).where(eq(users.id, log.userId)).get() : null;
        return { ...log, user: user ? { username: user.username, displayName: user.displayName } : null };
      }));
    }
  );

  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    const log = await db.select().from(auditLogs).where(eq(auditLogs.id, id)).get();
    if (!log) return reply.status(404).send({ error: 'Audit log not found' });
    return log;
  });
};
