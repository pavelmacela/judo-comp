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

  // PDF visual bracket (estilo ippon.org)
  fastify.get<{ Querystring: { categoryId: string } }>('/pdf/bracket-visual', async (request, reply) => {
    const { categoryId } = request.query;
    const cat = await db.select().from(categories).where(eq(categories.id, categoryId)).get();
    if (!cat) return reply.status(404).send({ error: 'Category not found' });

    const catMatches = await db.select().from(matches).where(eq(matches.categoryId, categoryId)).all();
    const allCompetitors = await db.select().from(competitors).all();
    const allClubs = await db.select().from(clubs).all();

    const html = generateVisualBracketHtml(cat, catMatches, allCompetitors, allClubs);
    reply.type('text/html');
    return html;
  });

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

function generateVisualBracketHtml(cat: any, allMatches: any[], allCompetitors: any[], allClubs: any[]): string {
  const compName = (id: string | null) => {
    if (!id) return '';
    const c = allCompetitors.find(x => x.id === id);
    return c ? `${c.lastName.toUpperCase()}, ${c.firstName}` : '';
  };
  const clubAbbrev = (id: string | null) => {
    if (!id) return '';
    const c = allCompetitors.find(x => x.id === id);
    if (!c?.clubId) return '';
    const club = allClubs.find(x => x.id === c.clubId);
    return club?.abbreviation || club?.name?.slice(0, 6).toUpperCase() || '';
  };

  const mainMatches = allMatches.filter(m => m.bracketType === 'main')
    .sort((a, b) => (a.bracketRound || 0) - (b.bracketRound || 0) || (a.bracketPosition || 0) - (b.bracketPosition || 0));
  const repechageMatches = allMatches.filter(m => m.bracketType === 'repechage');
  const bronzeMatches = allMatches.filter(m => m.bracketType === 'bronze');

  const totalRounds = Math.max(...mainMatches.map(m => m.bracketRound || 0), 1);
  const firstRoundCount = Math.pow(2, totalRounds - 1);

  // SVG dimensions
  const slotW = 220;
  const slotH = 56;
  const gapY = 16;
  const roundGap = 60;
  const totalH = firstRoundCount * (slotH * 2 + gapY) + 80;
  const totalW = totalRounds * (slotW + roundGap) + 200;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" style="font-family: Arial, sans-serif;">`;

  svg += `<rect width="100%" height="100%" fill="white"/>`;
  svg += `<text x="${totalW / 2}" y="30" text-anchor="middle" font-size="20" font-weight="bold" fill="#1e293b">${cat?.name || ''}</text>`;
  svg += `<text x="${totalW / 2}" y="50" text-anchor="middle" font-size="12" fill="#64748b">Sistema: ${cat?.competitionSystem || '-'} | ${mainMatches.length} combates</text>`;

  // Position calculation per round
  const positions = new Map<string, { x: number; y: number }>();

  for (let round = 1; round <= totalRounds; round++) {
    const matchesInRound = firstRoundCount / Math.pow(2, round - 1);
    const xRound = 60 + (round - 1) * (slotW + roundGap);
    const verticalSpacing = totalH / (matchesInRound + 1);

    for (let pos = 1; pos <= matchesInRound; pos++) {
      const yMatch = pos * verticalSpacing - slotH;
      const m = mainMatches.find(mm => mm.bracketRound === round && mm.bracketPosition === pos);
      if (!m) continue;

      positions.set(m.id, { x: xRound, y: yMatch });

      const c1Name = compName(m.competitor1Id) || (round === 1 ? '— BYE —' : '');
      const c1Club = clubAbbrev(m.competitor1Id);
      const c2Name = compName(m.competitor2Id) || (round === 1 ? '— BYE —' : '');
      const c2Club = clubAbbrev(m.competitor2Id);
      const winnerColor = m.winnerId === m.competitor1Id ? 'white' : (m.winnerId === m.competitor2Id ? 'blue' : null);
      const isFinal = round === totalRounds;

      // White slot
      const whiteFill = winnerColor === 'white' ? '#fef3c7' : '#ffffff';
      const whiteBorder = winnerColor === 'white' ? '#f59e0b' : '#94a3b8';
      svg += `<rect x="${xRound}" y="${yMatch}" width="${slotW}" height="${slotH}" fill="${whiteFill}" stroke="${whiteBorder}" stroke-width="${winnerColor === 'white' ? 2 : 1}"/>`;
      svg += `<text x="${xRound + 8}" y="${yMatch + 22}" font-size="12" font-weight="${winnerColor === 'white' ? 'bold' : 'normal'}" fill="#000">${escapeXml(c1Name).slice(0, 28)}</text>`;
      svg += `<text x="${xRound + 8}" y="${yMatch + 42}" font-size="10" fill="#64748b">${escapeXml(c1Club)}</text>`;

      // Blue slot
      const blueFill = winnerColor === 'blue' ? '#fef3c7' : '#dbeafe';
      const blueBorder = winnerColor === 'blue' ? '#f59e0b' : '#3b82f6';
      svg += `<rect x="${xRound}" y="${yMatch + slotH}" width="${slotW}" height="${slotH}" fill="${blueFill}" stroke="${blueBorder}" stroke-width="${winnerColor === 'blue' ? 2 : 1}"/>`;
      svg += `<text x="${xRound + 8}" y="${yMatch + slotH + 22}" font-size="12" font-weight="${winnerColor === 'blue' ? 'bold' : 'normal'}" fill="#000">${escapeXml(c2Name).slice(0, 28)}</text>`;
      svg += `<text x="${xRound + 8}" y="${yMatch + slotH + 42}" font-size="10" fill="#64748b">${escapeXml(c2Club)}</text>`;

      // Round label on first match
      if (pos === 1) {
        const roundLabel = isFinal ? 'FINAL' : round === totalRounds - 1 ? 'SEMIFINAL' : round === totalRounds - 2 ? 'CUARTOS' : `RONDA ${round}`;
        svg += `<text x="${xRound + slotW / 2}" y="75" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e40af">${roundLabel}</text>`;
      }

      // Connector line to next round
      if (round < totalRounds) {
        const nextRound = round + 1;
        const nextPos = Math.ceil(pos / 2);
        const nextX = 60 + (nextRound - 1) * (slotW + roundGap);
        const nextVS = totalH / (firstRoundCount / Math.pow(2, nextRound - 1) + 1);
        const nextY = nextPos * nextVS - slotH;
        const fromX = xRound + slotW;
        const fromY = yMatch + slotH; // middle of the match (between white and blue)
        const toX = nextX;
        const isUpperPair = pos % 2 === 1;
        const toY = nextY + (isUpperPair ? 0 : slotH);
        const midX = fromX + roundGap / 2;
        svg += `<polyline points="${fromX},${fromY} ${midX},${fromY} ${midX},${toY + slotH / 2} ${toX},${toY + slotH / 2}" fill="none" stroke="#94a3b8" stroke-width="1.5"/>`;
      }
    }
  }

  // Bronze matches (right side, separate area)
  if (bronzeMatches.length > 0) {
    const bronzeY = totalH - 200;
    bronzeMatches.forEach((m, idx) => {
      const xB = 60 + idx * (slotW + 30);
      svg += `<text x="${xB + slotW / 2}" y="${bronzeY - 20}" text-anchor="middle" font-size="13" font-weight="bold" fill="#a16207">🥉 BRONCE ${idx + 1}</text>`;

      const c1Name = compName(m.competitor1Id) || 'TBD';
      const c2Name = compName(m.competitor2Id) || 'TBD';
      const winnerColor = m.winnerId === m.competitor1Id ? 'white' : (m.winnerId === m.competitor2Id ? 'blue' : null);

      const whiteFill = winnerColor === 'white' ? '#fef3c7' : '#ffffff';
      svg += `<rect x="${xB}" y="${bronzeY}" width="${slotW}" height="${slotH}" fill="${whiteFill}" stroke="#a16207"/>`;
      svg += `<text x="${xB + 8}" y="${bronzeY + 32}" font-size="12" font-weight="${winnerColor === 'white' ? 'bold' : 'normal'}">${escapeXml(c1Name).slice(0, 28)}</text>`;

      const blueFill = winnerColor === 'blue' ? '#fef3c7' : '#dbeafe';
      svg += `<rect x="${xB}" y="${bronzeY + slotH}" width="${slotW}" height="${slotH}" fill="${blueFill}" stroke="#a16207"/>`;
      svg += `<text x="${xB + 8}" y="${bronzeY + slotH + 32}" font-size="12" font-weight="${winnerColor === 'blue' ? 'bold' : 'normal'}">${escapeXml(c2Name).slice(0, 28)}</text>`;
    });
  }

  svg += `</svg>`;

  const body = `
    <style>
      body { background: white; margin: 0; padding: 20px; }
      h1 { color: #b91c1c; border-bottom: 3px solid #b91c1c; padding-bottom: 8px; margin: 0 0 12px 0; }
      .info { color: #64748b; margin-bottom: 20px; font-size: 13px; }
      .bracket { overflow-x: auto; padding-bottom: 20px; }
      @media print {
        body { padding: 5mm; }
        @page { size: A3 landscape; margin: 5mm; }
      }
    </style>
    <h1>SORTEO - ${cat?.name || ''}</h1>
    <div class="info">Generado: ${new Date().toLocaleString('es-ES')} | Sistema: ${cat?.competitionSystem || '-'}</div>
    <div class="bracket">${svg}</div>
  `;

  return pageWrapper(`Bracket - ${cat?.name || ''}`, body);
}

function escapeXml(str: string): string {
  return (str || '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));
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
