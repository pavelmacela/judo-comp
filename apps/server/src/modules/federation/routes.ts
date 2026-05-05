import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { competitions, categories, results, competitors, clubs, matches } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';

function escapeXml(str: string): string {
  return str.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]!));
}

export const federationRoutes: FastifyPluginAsync = async (fastify) => {
  // Export to RFEJYDA / IJF compatible XML format
  fastify.get<{ Querystring: { competitionId: string; format?: string } }>(
    '/export-xml',
    async (request, reply) => {
      const { competitionId, format = 'rfejyda' } = request.query;

      const comp = await db.select().from(competitions).where(eq(competitions.id, competitionId)).get();
      if (!comp) return reply.status(404).send({ error: 'Competition not found' });

      const cats = await db.select().from(categories).where(eq(categories.competitionId, competitionId)).all();
      const allResults = await db.select().from(results).where(eq(results.competitionId, competitionId)).all();
      const allCompetitors = await db.select().from(competitors).all();
      const allClubs = await db.select().from(clubs).all();
      const allMatches = await db.select().from(matches).where(eq(matches.competitionId, competitionId)).all();

      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;

      if (format === 'ijf') {
        xml += `<IJFExport version="1.0" generatedBy="JudoComp" generatedAt="${new Date().toISOString()}">\n`;
      } else {
        xml += `<RFEJYDAResultados version="1.0" generadoPor="JudoComp" fecha="${new Date().toISOString()}">\n`;
      }

      xml += `  <Competition id="${comp.id}">\n`;
      xml += `    <Name>${escapeXml(comp.name)}</Name>\n`;
      xml += `    <Date>${comp.dateStart}</Date>\n`;
      xml += `    <Location>${escapeXml(comp.locationCity || '')}, ${escapeXml(comp.locationCountry || 'ES')}</Location>\n`;
      xml += `    <Type>${comp.competitionType}</Type>\n`;
      xml += `    <Rules>${comp.rulesVersion}</Rules>\n`;
      xml += `  </Competition>\n`;

      xml += `  <Categories>\n`;
      for (const cat of cats) {
        xml += `    <Category id="${cat.id}" ageGroup="${cat.ageGroup}" sex="${cat.sex}">\n`;
        xml += `      <Name>${escapeXml(cat.name)}</Name>\n`;
        if (cat.weightMaxKg) xml += `      <WeightMax>${cat.weightMaxKg}</WeightMax>\n`;
        if (cat.weightMinKg) xml += `      <WeightMin>${cat.weightMinKg}</WeightMin>\n`;
        xml += `      <System>${cat.competitionSystem}</System>\n`;
        xml += `      <MatchCount>${allMatches.filter(m => m.categoryId === cat.id).length}</MatchCount>\n`;
        xml += `    </Category>\n`;
      }
      xml += `  </Categories>\n`;

      xml += `  <Results>\n`;
      for (const r of allResults) {
        const comp = allCompetitors.find(c => c.id === r.competitorId);
        const club = allClubs.find(c => c.id === comp?.clubId);
        if (!comp) continue;

        xml += `    <Result>\n`;
        xml += `      <CategoryId>${r.categoryId}</CategoryId>\n`;
        xml += `      <Placement>${r.placement}</Placement>\n`;
        if (r.medal) xml += `      <Medal>${r.medal}</Medal>\n`;
        xml += `      <Points>${r.pointsAwarded}</Points>\n`;
        xml += `      <Competitor>\n`;
        xml += `        <FirstName>${escapeXml(comp.firstName)}</FirstName>\n`;
        xml += `        <LastName>${escapeXml(comp.lastName)}</LastName>\n`;
        xml += `        <Sex>${comp.sex}</Sex>\n`;
        xml += `        <Country>${comp.country}</Country>\n`;
        if (comp.licenseNumber) xml += `        <License>${escapeXml(comp.licenseNumber)}</License>\n`;
        if (comp.dateOfBirth) xml += `        <BirthDate>${comp.dateOfBirth}</BirthDate>\n`;
        if (club) {
          xml += `        <Club>\n`;
          xml += `          <Name>${escapeXml(club.name)}</Name>\n`;
          if (club.federationCode) xml += `          <FederationCode>${escapeXml(club.federationCode)}</FederationCode>\n`;
          xml += `        </Club>\n`;
        }
        xml += `      </Competitor>\n`;
        xml += `    </Result>\n`;
      }
      xml += `  </Results>\n`;

      if (format === 'ijf') {
        xml += `</IJFExport>\n`;
      } else {
        xml += `</RFEJYDAResultados>\n`;
      }

      reply.type('application/xml')
        .header('Content-Disposition', `attachment; filename="${comp.name.replace(/[^a-z0-9]/gi, '_')}_${format}.xml"`);
      return xml;
    }
  );

  // Upload to federation endpoint
  fastify.post<{ Body: { competitionId: string; endpoint: string; apiKey?: string; format?: string } }>(
    '/upload',
    async (request, reply) => {
      const { competitionId, endpoint, apiKey, format = 'rfejyda' } = request.body as any;

      const xmlRes = await fetch(`http://localhost:3000/api/federation/export-xml?competitionId=${competitionId}&format=${format}`);
      const xml = await xmlRes.text();

      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/xml' };
        if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

        const res = await fetch(endpoint, { method: 'POST', headers, body: xml });
        if (!res.ok) throw new Error(`Federation server returned ${res.status}`);

        return { uploaded: true, xmlSize: xml.length, response: await res.text().catch(() => '') };
      } catch (e: any) {
        return reply.status(500).send({ error: e.message });
      }
    }
  );
};
