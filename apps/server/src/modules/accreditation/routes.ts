import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { accreditations, competitors, referees, clubs, competitions } from '@judo-comp/db-schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export const accreditationRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { competitionId: string } }>('/', async (request) => {
    const { competitionId } = request.query;
    const list = await db.select().from(accreditations)
      .where(eq(accreditations.competitionId, competitionId)).all();

    return await Promise.all(list.map(async a => {
      let person: any = null;
      if (a.personType === 'competitor') {
        person = await db.select().from(competitors).where(eq(competitors.id, a.personId)).get();
      } else if (a.personType === 'referee') {
        person = await db.select().from(referees).where(eq(referees.id, a.personId)).get();
      }
      return { ...a, person };
    }));
  });

  // Generate accreditations for all competitors of a competition
  fastify.post<{ Body: { competitionId: string } }>(
    '/generate-all',
    async (request, reply) => {
      const { competitionId } = request.body as any;

      const allCompetitors = await db.select().from(competitors).all();
      const allReferees = await db.select().from(referees).all();

      let count = 0;
      let badgeNum = 1;

      for (const c of allCompetitors) {
        const exists = await db.select().from(accreditations)
          .where(and(
            eq(accreditations.competitionId, competitionId),
            eq(accreditations.personType, 'competitor'),
            eq(accreditations.personId, c.id)
          )).get();

        if (!exists) {
          const id = nanoid();
          const badgeNumber = `C${String(badgeNum++).padStart(4, '0')}`;
          await db.insert(accreditations).values({
            id,
            competitionId,
            personType: 'competitor',
            personId: c.id,
            badgeNumber,
            qrCode: `acc:${id}`,
          });
          count++;
        }
      }

      for (const r of allReferees) {
        const exists = await db.select().from(accreditations)
          .where(and(
            eq(accreditations.competitionId, competitionId),
            eq(accreditations.personType, 'referee'),
            eq(accreditations.personId, r.id)
          )).get();

        if (!exists) {
          const id = nanoid();
          const badgeNumber = `R${String(badgeNum++).padStart(4, '0')}`;
          await db.insert(accreditations).values({
            id,
            competitionId,
            personType: 'referee',
            personId: r.id,
            badgeNumber,
            qrCode: `acc:${id}`,
          });
          count++;
        }
      }

      return { generated: count };
    }
  );

  // Print accreditation as HTML page (for printing)
  fastify.get<{ Params: { id: string } }>('/print/:id', async (request, reply) => {
    const { id } = request.params;
    const acc = await db.select().from(accreditations).where(eq(accreditations.id, id)).get();
    if (!acc) return reply.status(404).send({ error: 'Not found' });

    const comp = await db.select().from(competitions).where(eq(competitions.id, acc.competitionId)).get();
    let person: any = null;
    let club: any = null;
    if (acc.personType === 'competitor') {
      person = await db.select().from(competitors).where(eq(competitors.id, acc.personId)).get();
      if (person?.clubId) club = await db.select().from(clubs).where(eq(clubs.id, person.clubId)).get();
    } else if (acc.personType === 'referee') {
      person = await db.select().from(referees).where(eq(referees.id, acc.personId)).get();
    }

    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(acc.qrCode || acc.id)}`;
    const roleColor = acc.personType === 'referee' ? '#dc2626' : acc.personType === 'competitor' ? '#1e40af' : '#0f172a';

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<title>Acreditacion ${acc.badgeNumber}</title>
<style>
  body { font-family: Arial; margin: 0; padding: 20px; background: #f1f5f9; }
  .badge { width: 320px; height: 480px; margin: 0 auto; background: white; border: 3px solid ${roleColor}; border-radius: 12px; overflow: hidden; }
  .badge .header { background: ${roleColor}; color: white; padding: 20px; text-align: center; }
  .badge .body { padding: 20px; text-align: center; }
  .badge h1 { margin: 0; font-size: 24px; }
  .badge h2 { margin: 8px 0; font-size: 18px; }
  .badge .badge-num { font-size: 32px; font-weight: bold; color: ${roleColor}; margin: 16px 0; }
  .badge .qr { margin: 16px 0; }
  .badge .role { background: ${roleColor}; color: white; padding: 6px 12px; border-radius: 4px; display: inline-block; font-size: 12px; }
  @media print { body { background: white; padding: 0; } }
</style></head><body>
<div class="badge">
  <div class="header">
    <h1>${comp?.name || ''}</h1>
    <p style="margin: 4px 0 0; font-size: 12px;">${comp?.dateStart} - ${comp?.locationCity || ''}</p>
  </div>
  <div class="body">
    <h2>${person?.lastName || ''}, ${person?.firstName || ''}</h2>
    <p style="color: #666; margin: 4px 0;">${club?.name || person?.region || person?.country || ''}</p>
    <div class="role">${acc.personType === 'competitor' ? 'COMPETIDOR' : acc.personType === 'referee' ? 'ARBITRO' : acc.personType.toUpperCase()}</div>
    <div class="badge-num">${acc.badgeNumber}</div>
    <img src="${qrUrl}" class="qr" alt="QR" />
    <p style="font-size: 10px; color: #999; margin: 8px 0 0;">${acc.qrCode}</p>
  </div>
</div>
</body></html>`;
    reply.type('text/html');
    return html;
  });
};
