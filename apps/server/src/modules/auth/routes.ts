import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { users, userSessions } from '@judo-comp/db-schema';
import { eq, and, gt } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { createHash, randomBytes } from 'crypto';

function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}

function generateToken(): string {
  return randomBytes(32).toString('hex');
}

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: { username: string; password: string } }>('/login', async (request, reply) => {
    const { username, password } = request.body as any;

    const user = await db.select().from(users).where(eq(users.username, username)).get();
    if (!user || user.passwordHash !== hashPassword(password)) {
      return reply.status(401).send({ error: 'Usuario o contraseña incorrectos' });
    }
    if (!user.isActive) {
      return reply.status(401).send({ error: 'Usuario desactivado' });
    }

    const token = generateToken();
    const tokenHash = hashPassword(token);
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    await db.insert(userSessions).values({
      id: nanoid(),
      userId: user.id,
      tokenHash,
      expiresAt: expires,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'] || '',
    });

    await db.update(users).set({ lastLoginAt: new Date().toISOString() }).where(eq(users.id, user.id));

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
      },
    };
  });

  fastify.post<{ Body: { token: string } }>('/verify', async (request, reply) => {
    const { token } = request.body as any;
    const tokenHash = hashPassword(token);

    const session = await db.select().from(userSessions)
      .where(and(
        eq(userSessions.tokenHash, tokenHash),
        gt(userSessions.expiresAt, new Date().toISOString())
      )).get();

    if (!session) return reply.status(401).send({ error: 'Sesion invalida o expirada' });

    const user = await db.select().from(users).where(eq(users.id, session.userId)).get();
    if (!user) return reply.status(401).send({ error: 'Usuario no encontrado' });

    return {
      user: { id: user.id, username: user.username, displayName: user.displayName, role: user.role },
    };
  });

  fastify.post<{ Body: { token: string } }>('/logout', async (request) => {
    const { token } = request.body as any;
    const tokenHash = hashPassword(token);
    await db.delete(userSessions).where(eq(userSessions.tokenHash, tokenHash));
    return { success: true };
  });

  fastify.get('/users', async () => {
    return await db.select({
      id: users.id, username: users.username, displayName: users.displayName,
      role: users.role, isActive: users.isActive, lastLoginAt: users.lastLoginAt,
    }).from(users).all();
  });

  fastify.post<{ Body: { username: string; password: string; displayName: string; role: string } }>(
    '/users',
    async (request, reply) => {
      const { username, password, displayName, role } = request.body as any;
      try {
        const id = nanoid();
        await db.insert(users).values({
          id, username, passwordHash: hashPassword(password), displayName, role, isActive: true,
        });
        return reply.status(201).send({ id });
      } catch (e: any) {
        return reply.status(400).send({ error: e.message });
      }
    }
  );
};
