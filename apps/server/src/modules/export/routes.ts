import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { results, categories, competitors, clubs, clubRankings, competitions, matches, referees, refereeAssignments, tatamis } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';

// Simple HTML-to-PDF approach: return HTML that browsers can print as PDF
// In production, replace with @react-pdf/renderer or puppeteer

export const exportRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { competitionId: string } }>(
    '/pdf/results',
    async (request, reply) => {
      const { competitionId } = request.query;
      const comp = await db.select().from(competitions).where(eq(competitions.id, competitionId)).get();
      const cats = await db.select().from(categories).where(eq(categories.competitionId, competitionId)).all();
      const allResults = await db.select().from(results).where(eq(results.competitionId, competitionId)).all();
      const allCompetitors = await db.select().from(competitors).all();

      const html = generateResultsHtml(comp, cats, allResults, allCompetitors);
      reply.type('text/html').header('Content-Disposition', `inline; filename="resultados.html"`);
      return html;
    }
  );

  fastify.get<{ Querystring: { competitionId: string } }>(
    '/pdf/medals',
    async (request, reply) => {
      const { competitionId } = request.query;
      const comp = await db.select().from(competitions).where(eq(competitions.id, competitionId)).get();
      const rankings = await db.select().from(clubRankings).where(eq(clubRankings.competitionId, competitionId)).all();
      const allClubs = await db.select().from(clubs).all();

      const html = generateMedalsHtml(comp, rankings, allClubs);
      reply.type('text/html');
      return html;
    }
  );

  fastify.get<{ Querystring: { competitionId: string } }>(
    '/pdf/competitors',
    async (request, reply) => {
      const { competitionId } = request.query;
      const comp = await db.select().from(competitions).where(eq(competitions.id, competitionId)).get();
      const allCompetitors = await db.select().from(competitors).all();
      const allClubs = await db.select().from(clubs).all();

      const html = generateCompetitorsHtml(comp, allCompetitors, allClubs);
      reply.type('text/html');
      return html;
    }
  );

  fastify.get<{ Querystring: { competitionId: string } }>(
    '/pdf/brackets',
    async (request, reply) => {
      const { competitionId } = request.query;
      const comp = await db.select().from(competitions).where(eq(competitions.id, competitionId)).get();
      const cats = await db.select().from(categories).where(eq(categories.competitionId, competitionId)).all();
      const allMatches = await db.select().from(matches).where(eq(matches.competitionId, competitionId)).all();
      const allCompetitors = await db.select().from(competitors).all();

      const html = generateBracketsHtml(comp, cats, allMatches, allCompetitors);
      reply.type('text/html');
      return html;
    }
  );

  // PDF de arbitros
  fastify.get<{ Querystring: { competitionId: string } }>('/pdf/referees', async (request, reply) => {
    const { competitionId } = request.query;
    const allRefs = await db.select().from(referees).all();
    const assigns = await db.select().from(refereeAssignments)
      .where(eq(refereeAssignments.competitionId, competitionId)).all();
    const allTatamis = await db.select().from(tatamis).where(eq(tatamis.competitionId, competitionId)).all();
    const html = generateRefereesHtml(allRefs, assigns, allTatamis);
    reply.type('text/html');
    return html;
  });

  // PDF nations overview
  fastify.get<{ Querystring: { competitionId: string } }>('/pdf/nations', async (request, reply) => {
    const allCompetitors = await db.select().from(competitors).all();
    const html = generateNationsHtml(allCompetitors);
    reply.type('text/html');
    return html;
  });

  // PDF contest sheet (per category)
  fastify.get<{ Querystring: { categoryId: string } }>('/pdf/contest-sheet', async (request, reply) => {
    const { categoryId } = request.query;
    const cat = await db.select().from(categories).where(eq(categories.id, categoryId)).get();
    const catMatches = await db.select().from(matches).where(eq(matches.categoryId, categoryId)).all();
    const allCompetitors = await db.select().from(competitors).all();
    const html = generateContestSheetHtml(cat, catMatches, allCompetitors);
    reply.type('text/html');
    return html;
  });

  fastify.get<{ Querystring: { competitionId: string; categoryId: string } }>(
    '/pdf/weighin',
    async (request, reply) => {
      const { competitionId, categoryId } = request.query;
      const cat = await db.select().from(categories).where(eq(categories.id, categoryId)).get();
      const allCompetitors = await db.select().from(competitors).all();
      const allClubs = await db.select().from(clubs).all();

      const html = generateWeighinHtml(cat, allCompetitors, allClubs);
      reply.type('text/html');
      return html;
    }
  );
};

function pageWrapper(title: string, body: string): string {
  return `<!DOCTYPE html><html><head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 20px; color: #1e293b; }
  h1 { color: #b91c1c; border-bottom: 3px solid #b91c1c; padding-bottom: 8px; }
  h2 { color: #1e40af; margin-top: 24px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 12px; }
  th { background: #b91c1c; color: white; padding: 8px; text-align: left; }
  td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
  tr:nth-child(even) { background: #f8fafc; }
  .gold { color: #d97706; font-weight: bold; }
  .silver { color: #94a3b8; font-weight: bold; }
  .bronze { color: #a16207; font-weight: bold; }
  .header { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 11px; color: #64748b; }
  .print-btn { position: fixed; top: 10px; right: 10px; padding: 8px 16px; background: #b91c1c; color: white; border: none; border-radius: 4px; cursor: pointer; }
  @media print { .print-btn { display: none; } }
</style>
</head><body>
<button class="print-btn" onclick="window.print()">🖨 Imprimir / Guardar PDF</button>
${body}
</body></html>`;
}

function generateResultsHtml(comp: any, cats: any[], results: any[], competitors: any[]): string {
  const compName = (id: string) => {
    const c = competitors.find(x => x.id === id);
    return c ? `${c.lastName.toUpperCase()}, ${c.firstName}` : '-';
  };

  const sections = cats.map(cat => {
    const catResults = results.filter(r => r.categoryId === cat.id).sort((a, b) => a.placement - b.placement);
    if (catResults.length === 0) return '';
    return `
      <h2>${cat.name}</h2>
      <table>
        <thead><tr><th>Posicion</th><th>Medalla</th><th>Competidor</th></tr></thead>
        <tbody>
          ${catResults.map(r => `<tr>
            <td>${r.placement}</td>
            <td class="${r.medal || ''}">${r.medal === 'gold' ? '🥇 ORO' : r.medal === 'silver' ? '🥈 PLATA' : r.medal === 'bronze' ? '🥉 BRONCE' : ''}</td>
            <td>${compName(r.competitorId)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    `;
  }).join('');

  const body = `
    <div class="header">
      <div><strong>${comp?.name || ''}</strong></div>
      <div>${comp?.dateStart || ''} - ${comp?.locationCity || ''}</div>
    </div>
    <h1>RESULTADOS OFICIALES</h1>
    ${sections}
  `;

  return pageWrapper('Resultados', body);
}

function generateMedalsHtml(comp: any, rankings: any[], clubs: any[]): string {
  const clubName = (id: string) => clubs.find(c => c.id === id)?.name || id;

  const body = `
    <div class="header">
      <div><strong>${comp?.name || ''}</strong></div>
      <div>${comp?.dateStart || ''}</div>
    </div>
    <h1>MEDALLERO POR CLUBES</h1>
    <table>
      <thead><tr><th>#</th><th>Club</th><th>Oro</th><th>Plata</th><th>Bronce</th><th>Total</th><th>Puntos</th></tr></thead>
      <tbody>
        ${rankings.map(r => `<tr>
          <td><strong>${r.rankPosition}</strong></td>
          <td>${clubName(r.clubId)}</td>
          <td class="gold">${r.goldCount}</td>
          <td class="silver">${r.silverCount}</td>
          <td class="bronze">${r.bronzeCount}</td>
          <td><strong>${r.goldCount + r.silverCount + r.bronzeCount}</strong></td>
          <td>${r.totalPoints}</td>
        </tr>`).join('')}
      </tbody>
    </table>
  `;

  return pageWrapper('Medallero', body);
}

function generateCompetitorsHtml(comp: any, competitors: any[], clubs: any[]): string {
  const clubName = (id: string | null) => clubs.find(c => c.id === id)?.name || '-';

  const body = `
    <h1>LISTA DE COMPETIDORES - ${comp?.name || ''}</h1>
    <table>
      <thead><tr><th>Apellidos, Nombre</th><th>Sexo</th><th>Peso</th><th>Club</th><th>Licencia</th></tr></thead>
      <tbody>
        ${competitors.map(c => `<tr>
          <td>${c.lastName.toUpperCase()}, ${c.firstName}</td>
          <td>${c.sex}</td>
          <td>${c.weightKg ? c.weightKg + 'kg' : '-'}</td>
          <td>${clubName(c.clubId)}</td>
          <td>${c.licenseNumber || '-'}</td>
        </tr>`).join('')}
      </tbody>
    </table>
  `;

  return pageWrapper('Competidores', body);
}

function generateBracketsHtml(comp: any, cats: any[], matches: any[], competitors: any[]): string {
  const compName = (id: string | null) => {
    if (!id) return 'TBD';
    const c = competitors.find(x => x.id === id);
    return c ? `${c.lastName.toUpperCase()}, ${c.firstName}` : 'TBD';
  };

  const sections = cats.map(cat => {
    const catMatches = matches.filter(m => m.categoryId === cat.id).sort((a, b) => (a.bracketRound || 0) - (b.bracketRound || 0));
    if (catMatches.length === 0) return '';
    return `
      <h2>${cat.name}</h2>
      <table>
        <thead><tr><th>Ronda</th><th>Tipo</th><th>Blanco</th><th>vs</th><th>Azul</th><th>Ganador</th></tr></thead>
        <tbody>
          ${catMatches.map(m => `<tr>
            <td>R${m.bracketRound} P${m.bracketPosition}</td>
            <td>${m.bracketType}</td>
            <td>${compName(m.competitor1Id)}</td>
            <td>vs</td>
            <td>${compName(m.competitor2Id)}</td>
            <td><strong>${compName(m.winnerId)}</strong></td>
          </tr>`).join('')}
        </tbody>
      </table>
    `;
  }).join('');

  const body = `<h1>BRACKETS - ${comp?.name || ''}</h1>${sections}`;
  return pageWrapper('Brackets', body);
}

function generateRefereesHtml(refs: any[], assigns: any[], tatamis: any[]): string {
  const tatamiName = (id: string | null) => tatamis.find(t => t.id === id)?.name || (id ? '?' : '-');
  const sections = tatamis.map(t => {
    const tAssigns = assigns.filter(a => a.tatamiId === t.id);
    if (tAssigns.length === 0) return '';
    const refsInTatami = tAssigns.map(a => refs.find(r => r.id === a.refereeId)).filter(Boolean);
    return `
      <h2>Tatami ${t.tatamiNumber}</h2>
      <table>
        <thead><tr><th>Numero</th><th>Nombre</th><th>Region</th><th>Nivel</th><th>Rol</th></tr></thead>
        <tbody>
          ${refsInTatami.map(r => `<tr>
            <td>${r.refereeNumber}</td>
            <td>${r.lastName}, ${r.firstName}</td>
            <td>${r.region || '-'}</td>
            <td>${r.level || '-'}</td>
            <td>${tAssigns.find(a => a.refereeId === r.id)?.role || '-'}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    `;
  }).join('');

  const body = `<h1>LISTA DE ARBITROS Y ASIGNACIONES</h1>${sections}`;
  return pageWrapper('Arbitros', body);
}

function generateNationsHtml(competitors: any[]): string {
  const counts = new Map<string, number>();
  for (const c of competitors) counts.set(c.country, (counts.get(c.country) || 0) + 1);
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);

  const body = `
    <h1>NACIONES PARTICIPANTES</h1>
    <table>
      <thead><tr><th>Pais</th><th>Numero de competidores</th></tr></thead>
      <tbody>${sorted.map(([c, n]) => `<tr><td>${c}</td><td><strong>${n}</strong></td></tr>`).join('')}</tbody>
    </table>
  `;
  return pageWrapper('Naciones', body);
}

function generateContestSheetHtml(cat: any, matches: any[], competitors: any[]): string {
  const compName = (id: string | null) => {
    if (!id) return '_______________';
    const c = competitors.find(x => x.id === id);
    return c ? `${c.lastName.toUpperCase()}, ${c.firstName}` : '_______________';
  };

  const sortedMatches = matches.sort((a, b) => (a.bracketRound || 0) - (b.bracketRound || 0));
  const body = `
    <h1>HOJA DE COMBATES - ${cat?.name || ''}</h1>
    <p><strong>Sistema:</strong> ${cat?.competitionSystem || '-'}</p>
    ${sortedMatches.map(m => `
      <div style="border: 2px solid #333; padding: 12px; margin-bottom: 10px; page-break-inside: avoid;">
        <p style="margin: 0 0 8px 0;"><strong>Combate #${m.tatamiOrder || '-'}</strong>
          | Ronda: R${m.bracketRound} P${m.bracketPosition}
          | Tipo: ${m.bracketType}
        </p>
        <table style="width: 100%; margin: 0;">
          <tr>
            <td style="background: white; border: 1px solid #999; padding: 8px; width: 45%;">
              <strong>BLANCO:</strong><br>
              ${compName(m.competitor1Id)}
            </td>
            <td style="text-align: center; width: 10%; font-weight: bold;">VS</td>
            <td style="background: #2563eb; color: white; border: 1px solid #999; padding: 8px; width: 45%;">
              <strong>AZUL:</strong><br>
              ${compName(m.competitor2Id)}
            </td>
          </tr>
        </table>
        <p style="margin: 8px 0 0 0; color: #666; font-size: 11px;">
          Ganador: _________________________ | Tiempo: ____:____ | Metodo: _________
        </p>
      </div>
    `).join('')}
  `;
  return pageWrapper('Hojas Combate', body);
}

function generateWeighinHtml(cat: any, competitors: any[], clubs: any[]): string {
  const clubName = (id: string | null) => clubs.find(c => c.id === id)?.name || '-';

  const body = `
    <h1>HOJA DE PESAJE - ${cat?.name || ''}</h1>
    <p><strong>Limite peso:</strong> ${cat?.weightMinKg || ''} a ${cat?.weightMaxKg || '+'} kg</p>
    <table>
      <thead><tr><th>Apellidos, Nombre</th><th>Club</th><th>Peso</th><th>Firma</th></tr></thead>
      <tbody>
        ${competitors.map(c => `<tr>
          <td>${c.lastName.toUpperCase()}, ${c.firstName}</td>
          <td>${clubName(c.clubId)}</td>
          <td style="border-bottom: 1px solid #94a3b8; min-width: 80px;">&nbsp;</td>
          <td style="border-bottom: 1px solid #94a3b8; min-width: 100px;">&nbsp;</td>
        </tr>`).join('')}
      </tbody>
    </table>
  `;

  return pageWrapper('Pesaje', body);
}
