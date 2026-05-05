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

  // List files available on the server (scans common folders)
  fastify.get('/files/scan', async () => {
    const fs = await import('fs/promises');
    const path = await import('path');
    const candidates = [
      './data/imports',
      'C:/EJU scoreboard2022',
      'C:/ijf_scoreboard2019',
      'C:/xampp/htdocs/ippon.org/data',
    ];

    const found: { path: string; name: string; size: number; modified: string }[] = [];
    for (const dir of candidates) {
      try {
        const entries = await fs.readdir(dir);
        for (const entry of entries) {
          if (entry.match(/\.(txt|csv|xls|xlsx|tsv)$/i)) {
            try {
              const full = path.join(dir, entry);
              const stat = await fs.stat(full);
              if (stat.isFile() && stat.size < 5 * 1024 * 1024) {
                found.push({
                  path: full,
                  name: entry,
                  size: stat.size,
                  modified: stat.mtime.toISOString(),
                });
              }
            } catch {}
          }
        }
      } catch {}
    }
    return { files: found };
  });

  // Read file content from server
  fastify.post<{ Body: { filePath: string } }>('/files/read', async (request, reply) => {
    const fs = await import('fs/promises');
    const { filePath } = request.body as any;
    // Security: only allow whitelisted directories
    const allowed = ['./data/imports', 'C:/EJU scoreboard2022', 'C:/ijf_scoreboard2019', 'C:/xampp/htdocs/ippon.org/data'];
    const normalized = filePath.replace(/\\/g, '/');
    if (!allowed.some(a => normalized.startsWith(a))) {
      return reply.status(403).send({ error: 'Path not allowed' });
    }
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return { content };
    } catch (e: any) {
      return reply.status(500).send({ error: e.message });
    }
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
