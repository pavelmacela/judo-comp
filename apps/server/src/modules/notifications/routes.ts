import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { clubs, results, competitions, competitors, categories } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

let smtpConfig: SmtpConfig | null = null;

export const notificationRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/config', async () => {
    if (!smtpConfig) return { configured: false };
    return { configured: true, host: smtpConfig.host, port: smtpConfig.port, from: smtpConfig.from };
  });

  fastify.post<{ Body: SmtpConfig }>('/config', async (request) => {
    smtpConfig = request.body as SmtpConfig;
    return { configured: true };
  });

  // Test email
  fastify.post<{ Body: { to: string } }>('/test', async (request, reply) => {
    if (!smtpConfig) return reply.status(400).send({ error: 'SMTP no configurado' });
    const { to } = request.body as any;

    try {
      await sendEmail(to, 'JudoComp - Email de prueba',
        '<h1>JudoComp</h1><p>Este es un email de prueba. La configuracion SMTP funciona correctamente.</p>');
      return { sent: true };
    } catch (e: any) {
      return reply.status(500).send({ error: e.message });
    }
  });

  // Send results to all clubs in a competition
  fastify.post<{ Body: { competitionId: string } }>('/send-results', async (request, reply) => {
    if (!smtpConfig) return reply.status(400).send({ error: 'SMTP no configurado' });
    const { competitionId } = request.body as any;

    const comp = await db.select().from(competitions).where(eq(competitions.id, competitionId)).get();
    if (!comp) return reply.status(404).send({ error: 'Competition not found' });

    const allClubs = await db.select().from(clubs).all();
    const allResults = await db.select().from(results).where(eq(results.competitionId, competitionId)).all();
    const allCompetitors = await db.select().from(competitors).all();
    const allCategories = await db.select().from(categories).all();

    let sent = 0;
    let failed = 0;

    for (const club of allClubs) {
      if (!club.contactEmail) continue;
      const clubCompetitorIds = allCompetitors.filter(c => c.clubId === club.id).map(c => c.id);
      const clubResults = allResults.filter(r => clubCompetitorIds.includes(r.competitorId));
      if (clubResults.length === 0) continue;

      const tableRows = clubResults.map(r => {
        const c = allCompetitors.find(x => x.id === r.competitorId);
        const cat = allCategories.find(x => x.id === r.categoryId);
        const medal = r.medal === 'gold' ? '🥇 ORO' : r.medal === 'silver' ? '🥈 PLATA' : r.medal === 'bronze' ? '🥉 BRONCE' : `${r.placement}º`;
        return `<tr><td>${cat?.name || '-'}</td><td>${c?.lastName}, ${c?.firstName}</td><td><strong>${medal}</strong></td></tr>`;
      }).join('');

      const html = `
        <h1>${comp.name}</h1>
        <p>Resultados de tu club <strong>${club.name}</strong>:</p>
        <table border="1" cellpadding="6" cellspacing="0">
          <thead style="background:#dc2626;color:white;">
            <tr><th>Categoria</th><th>Competidor</th><th>Resultado</th></tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
        <p style="margin-top:20px;color:#666;font-size:12px;">JudoComp - Sistema de Competiciones</p>
      `;

      try {
        await sendEmail(club.contactEmail, `${comp.name} - Resultados de ${club.name}`, html);
        sent++;
      } catch { failed++; }
    }

    return { sent, failed };
  });
};

async function sendEmail(to: string, subject: string, html: string) {
  if (!smtpConfig) throw new Error('SMTP not configured');

  // Lazy import nodemailer
  const nodemailer = await import('nodemailer').catch(() => null);
  if (!nodemailer) {
    console.log('[EMAIL SIMULATION] To:', to, '| Subject:', subject);
    console.log('[EMAIL SIMULATION] HTML:', html.slice(0, 200) + '...');
    return { simulated: true };
  }

  const transporter = nodemailer.default.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    auth: { user: smtpConfig.user, pass: smtpConfig.pass },
  });

  return await transporter.sendMail({ from: smtpConfig.from, to, subject, html });
}
