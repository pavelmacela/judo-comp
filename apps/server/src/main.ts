import Fastify from 'fastify';
import fastifyWebsocket from '@fastify/websocket';
import fastifyCors from '@fastify/cors';
import { runMigrations } from './db/migrate.js';
import { wsHub } from './ws/hub.js';
import { handleWebSocketConnection } from './ws/handler.js';
import { competitionRoutes } from './modules/competition/routes.js';
import { competitorRoutes } from './modules/competitors/routes.js';
import { categoryRoutes } from './modules/competition/category-routes.js';
import { bracketRoutes } from './modules/brackets/routes.js';
import { tatamiRoutes } from './modules/scheduling/routes.js';
import { resultRoutes } from './modules/results/routes.js';
import { weighinRoutes } from './modules/weighin/routes.js';
import { authRoutes } from './modules/auth/routes.js';
import { exportRoutes } from './modules/export/routes.js';
import { analyticsRoutes } from './modules/analytics/routes.js';
import { refereeRoutes } from './modules/referees/routes.js';
import { accreditationRoutes } from './modules/accreditation/routes.js';
import { rankingRoutes } from './modules/ranking/routes.js';
import { archiveRoutes } from './modules/archive/routes.js';
import { teamRoutes } from './modules/teams/routes.js';
import { backupRoutes } from './modules/backup/routes.js';
import { notificationRoutes } from './modules/notifications/routes.js';
import { federationRoutes } from './modules/federation/routes.js';
import { auditRoutes } from './modules/audit/routes.js';

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';

async function main() {
  console.log('[JUDO-COMP] Starting server v1.0.0 (Production)...');

  await runMigrations();
  await ensureDefaultUser();

  const app = Fastify({ logger: false });

  await app.register(fastifyCors, { origin: true });
  await app.register(fastifyWebsocket);

  app.register(async function (fastify) {
    fastify.get('/ws', { websocket: true }, (socket) => {
      handleWebSocketConnection(socket);
    });
  });

  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(competitionRoutes, { prefix: '/api/competitions' });
  await app.register(competitorRoutes, { prefix: '/api/competitors' });
  await app.register(categoryRoutes, { prefix: '/api/categories' });
  await app.register(bracketRoutes, { prefix: '/api/brackets' });
  await app.register(tatamiRoutes, { prefix: '/api/tatamis' });
  await app.register(resultRoutes, { prefix: '/api/results' });
  await app.register(weighinRoutes, { prefix: '/api/weighin' });
  await app.register(exportRoutes, { prefix: '/api/export' });
  await app.register(analyticsRoutes, { prefix: '/api/analytics' });
  await app.register(refereeRoutes, { prefix: '/api/referees' });
  await app.register(accreditationRoutes, { prefix: '/api/accreditations' });
  await app.register(rankingRoutes, { prefix: '/api/ranking' });
  await app.register(archiveRoutes, { prefix: '/api/archives' });
  await app.register(teamRoutes, { prefix: '/api/teams' });
  await app.register(backupRoutes, { prefix: '/api/backup' });
  await app.register(notificationRoutes, { prefix: '/api/notifications' });
  await app.register(federationRoutes, { prefix: '/api/federation' });
  await app.register(auditRoutes, { prefix: '/api/audit' });

  app.get('/api/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    clients: wsHub.clientCount,
    version: '1.0.0',
  }));

  wsHub.start();

  await app.listen({ port: PORT, host: HOST });
  console.log(`[JUDO-COMP] Server running on http://${HOST}:${PORT}`);
  console.log(`[JUDO-COMP] WebSocket available at ws://${HOST}:${PORT}/ws`);

  const shutdown = async () => {
    console.log('[JUDO-COMP] Shutting down...');
    wsHub.stop();
    await app.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

async function ensureDefaultUser() {
  const { db } = await import('./db/client.js');
  const { users } = await import('@judo-comp/db-schema');
  const { eq } = await import('drizzle-orm');
  const { nanoid } = await import('nanoid');
  const { createHash } = await import('crypto');

  const existing = await db.select().from(users).where(eq(users.username, 'admin')).get();
  if (!existing) {
    await db.insert(users).values({
      id: nanoid(),
      username: 'admin',
      passwordHash: createHash('sha256').update('admin1234').digest('hex'),
      displayName: 'Administrador',
      role: 'admin',
      isActive: true,
    });
    console.log('[JUDO-COMP] Created default admin (admin/admin1234)');
  }
}

main().catch((err) => {
  console.error('[JUDO-COMP] Fatal error:', err);
  process.exit(1);
});
