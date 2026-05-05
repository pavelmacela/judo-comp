import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import {
  competitions, categories, competitionRegistrations, competitors, clubs,
  matches, results, clubRankings, tatamis, eventArchives,
} from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { writeFile, readFile, mkdir, readdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';

const ARCHIVE_DIR = './data/archives';

if (!existsSync(ARCHIVE_DIR)) {
  await mkdir(ARCHIVE_DIR, { recursive: true });
}

export const archiveRoutes: FastifyPluginAsync = async (fastify) => {
  // Export full event as JSON file
  fastify.post<{ Body: { competitionId: string; archiveName?: string } }>(
    '/export',
    async (request, reply) => {
      const { competitionId, archiveName } = request.body as any;

      const comp = await db.select().from(competitions).where(eq(competitions.id, competitionId)).get();
      if (!comp) return reply.status(404).send({ error: 'Competition not found' });

      const data = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        competition: comp,
        categories: await db.select().from(categories).where(eq(categories.competitionId, competitionId)).all(),
        registrations: await db.select().from(competitionRegistrations).where(eq(competitionRegistrations.competitionId, competitionId)).all(),
        tatamis: await db.select().from(tatamis).where(eq(tatamis.competitionId, competitionId)).all(),
        matches: await db.select().from(matches).where(eq(matches.competitionId, competitionId)).all(),
        results: await db.select().from(results).where(eq(results.competitionId, competitionId)).all(),
        clubRankings: await db.select().from(clubRankings).where(eq(clubRankings.competitionId, competitionId)).all(),
      };

      // Get associated competitors and clubs (full snapshot)
      const competitorIds = new Set(data.registrations.map(r => r.competitorId));
      const allCompetitors = await db.select().from(competitors).all();
      data.registrations.forEach((r: any) => {
        const c = allCompetitors.find(c => c.id === r.competitorId);
        if (c) competitorIds.add(c.id);
      });

      const dataAny = data as any;
      dataAny.competitors = allCompetitors.filter(c => competitorIds.has(c.id));
      const clubIds = new Set(dataAny.competitors.map((c: any) => c.clubId).filter(Boolean));
      dataAny.clubs = (await db.select().from(clubs).all()).filter(c => clubIds.has(c.id));

      const filename = `${archiveName || comp.name.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.json`;
      const filepath = join(ARCHIVE_DIR, filename);
      const json = JSON.stringify(data, null, 2);
      await writeFile(filepath, json, 'utf-8');

      const archiveId = nanoid();
      await db.insert(eventArchives).values({
        id: archiveId,
        competitionId,
        archiveName: archiveName || comp.name,
        archiveType: 'export',
        filePath: filepath,
        fileSize: json.length,
      });

      return { archiveId, filename, size: json.length };
    }
  );

  // List archives
  fastify.get('/', async () => {
    const list = await db.select().from(eventArchives).all();
    return list;
  });

  // Download archive
  fastify.get<{ Params: { id: string } }>(
    '/download/:id',
    async (request, reply) => {
      const { id } = request.params;
      const archive = await db.select().from(eventArchives).where(eq(eventArchives.id, id)).get();
      if (!archive) return reply.status(404).send({ error: 'Archive not found' });

      const content = await readFile(archive.filePath, 'utf-8');
      reply.type('application/json').header('Content-Disposition', `attachment; filename="${archive.archiveName}.json"`);
      return content;
    }
  );

  // Import event from JSON
  fastify.post<{ Body: { content: string } }>(
    '/import',
    async (request, reply) => {
      try {
        const { content } = request.body as any;
        const data = JSON.parse(content);

        if (!data.competition || !data.version) {
          return reply.status(400).send({ error: 'Invalid archive format' });
        }

        // Insert competition with new ID
        const newCompId = nanoid();
        const oldCompId = data.competition.id;
        await db.insert(competitions).values({
          ...data.competition,
          id: newCompId,
          name: data.competition.name + ' (importado)',
        });

        // Map IDs from old -> new
        const idMap = new Map<string, string>();
        idMap.set(oldCompId, newCompId);

        // Insert clubs (if not existing)
        for (const club of data.clubs || []) {
          const existing = await db.select().from(clubs).where(eq(clubs.id, club.id)).get();
          if (!existing) await db.insert(clubs).values(club);
        }

        // Insert competitors (if not existing)
        for (const c of data.competitors || []) {
          const existing = await db.select().from(competitors).where(eq(competitors.id, c.id)).get();
          if (!existing) await db.insert(competitors).values(c);
        }

        // Insert categories with new IDs
        for (const cat of data.categories || []) {
          const newCatId = nanoid();
          idMap.set(cat.id, newCatId);
          await db.insert(categories).values({ ...cat, id: newCatId, competitionId: newCompId });
        }

        // Insert tatamis
        for (const t of data.tatamis || []) {
          const newTatId = nanoid();
          idMap.set(t.id, newTatId);
          await db.insert(tatamis).values({ ...t, id: newTatId, competitionId: newCompId });
        }

        // Insert registrations
        for (const r of data.registrations || []) {
          await db.insert(competitionRegistrations).values({
            ...r,
            id: nanoid(),
            competitionId: newCompId,
            categoryId: idMap.get(r.categoryId) || r.categoryId,
          });
        }

        return { success: true, newCompetitionId: newCompId };
      } catch (e: any) {
        return reply.status(400).send({ error: e.message });
      }
    }
  );

  fastify.delete<{ Params: { id: string } }>('/:id', async (request) => {
    const { id } = request.params;
    await db.delete(eventArchives).where(eq(eventArchives.id, id));
    return { deleted: true };
  });
};
