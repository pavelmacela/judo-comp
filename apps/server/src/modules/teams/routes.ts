import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import {
  teams, teamMembers, teamMatches, categories, competitors, clubs, matches,
} from '@judo-comp/db-schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';

// Standard team weight slots (typical in Spanish federations / IJF mixed teams)
export const STANDARD_TEAM_SLOTS = {
  mixed_5: ['M-73', 'F-57', 'M-90', 'F-70', 'M+90'],
  mixed_6: ['F-57', 'M-73', 'F-70', 'M-90', 'F+70', 'M+90'],
  male_5: ['M-60', 'M-66', 'M-73', 'M-81', 'M-90'],
  male_7: ['M-60', 'M-66', 'M-73', 'M-81', 'M-90', 'M-100', 'M+100'],
  female_5: ['F-48', 'F-52', 'F-57', 'F-63', 'F-70'],
  female_7: ['F-48', 'F-52', 'F-57', 'F-63', 'F-70', 'F-78', 'F+78'],
} as const;

export const teamRoutes: FastifyPluginAsync = async (fastify) => {
  // Get teams
  fastify.get<{ Querystring: { competitionId?: string; categoryId?: string } }>('/', async (request) => {
    const { competitionId, categoryId } = request.query;
    let teamsList;
    if (categoryId) {
      teamsList = await db.select().from(teams).where(eq(teams.categoryId, categoryId)).all();
    } else if (competitionId) {
      teamsList = await db.select().from(teams).where(eq(teams.competitionId, competitionId)).all();
    } else {
      teamsList = await db.select().from(teams).all();
    }

    return await Promise.all(teamsList.map(async t => {
      const members = await db.select().from(teamMembers).where(eq(teamMembers.teamId, t.id)).all();
      const club = t.clubId ? await db.select().from(clubs).where(eq(clubs.id, t.clubId)).get() : null;
      const memberData = await Promise.all(members.map(async m => {
        const c = await db.select().from(competitors).where(eq(competitors.id, m.competitorId)).get();
        return { ...m, competitor: c };
      }));
      return { ...t, club, members: memberData };
    }));
  });

  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;
    const team = await db.select().from(teams).where(eq(teams.id, id)).get();
    if (!team) return reply.status(404).send({ error: 'Team not found' });

    const members = await db.select().from(teamMembers).where(eq(teamMembers.teamId, id)).all();
    return { ...team, members };
  });

  fastify.post('/', async (request, reply) => {
    const { competitionId, categoryId, name, abbreviation, clubId, region, country, coachName } = request.body as any;
    if (!competitionId || !name) return reply.status(400).send({ error: 'competitionId y name obligatorios' });

    const id = nanoid();
    await db.insert(teams).values({
      id, competitionId, categoryId: categoryId || null, name,
      abbreviation: abbreviation || null, clubId: clubId || null,
      region: region || null, country: country || 'ES',
      coachName: coachName || null, status: 'registered',
    });
    return reply.status(201).send({ id });
  });

  fastify.delete<{ Params: { id: string } }>('/:id', async (request) => {
    const { id } = request.params;
    await db.delete(teams).where(eq(teams.id, id));
    return { deleted: true };
  });

  // Team members
  fastify.post<{ Params: { teamId: string }; Body: { competitorId: string; weightSlot: string; position: number; isReserve?: boolean } }>(
    '/:teamId/members',
    async (request, reply) => {
      const { teamId } = request.params;
      const { competitorId, weightSlot, position, isReserve } = request.body as any;

      const existing = await db.select().from(teamMembers)
        .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.competitorId, competitorId))).get();
      if (existing) return reply.status(409).send({ error: 'Competidor ya esta en este equipo' });

      const id = nanoid();
      await db.insert(teamMembers).values({
        id, teamId, competitorId, weightSlot, position, isReserve: !!isReserve,
      });
      return reply.status(201).send({ id });
    }
  );

  fastify.delete<{ Params: { id: string } }>('/members/:id', async (request) => {
    const { id } = request.params;
    await db.delete(teamMembers).where(eq(teamMembers.id, id));
    return { deleted: true };
  });

  // Generate team bracket: KO between teams, each match is N individual fights
  fastify.post<{ Body: { categoryId: string } }>(
    '/generate-bracket',
    async (request, reply) => {
      const { categoryId } = request.body as any;
      const cat = await db.select().from(categories).where(eq(categories.id, categoryId)).get();
      if (!cat) return reply.status(404).send({ error: 'Category not found' });
      if (!cat.isTeamCompetition) return reply.status(400).send({ error: 'Category is not a team competition' });

      const allTeams = await db.select().from(teams).where(eq(teams.categoryId, categoryId)).all();
      if (allTeams.length < 2) return reply.status(400).send({ error: 'Need at least 2 teams' });

      const slots = cat.teamWeightSlots ? JSON.parse(cat.teamWeightSlots) : STANDARD_TEAM_SLOTS.mixed_6;

      // Bracket KO between teams
      const n = allTeams.length;
      let bracketSize = 1;
      while (bracketSize < n) bracketSize *= 2;
      const totalRounds = Math.log2(bracketSize);

      const teamIds = allTeams.map(t => t.id);
      while (teamIds.length < bracketSize) teamIds.push(''); // BYE

      const teamMatchMap = new Map<string, string>();
      const created: string[] = [];

      for (let round = 1; round <= totalRounds; round++) {
        const matchesInRound = bracketSize / Math.pow(2, round);
        for (let pos = 1; pos <= matchesInRound; pos++) {
          const tmId = nanoid();
          teamMatchMap.set(`${round}-${pos}`, tmId);

          let t1: string | null = null;
          let t2: string | null = null;
          if (round === 1) {
            t1 = teamIds[(pos - 1) * 2] || null;
            t2 = teamIds[(pos - 1) * 2 + 1] || null;
          }

          const winnerToTeamMatchId = round < totalRounds
            ? teamMatchMap.get(`${round + 1}-${Math.ceil(pos / 2)}`) || null
            : null;
          const winnerToSlot = pos % 2 === 1 ? 1 : 2;

          await db.insert(teamMatches).values({
            id: tmId,
            competitionId: cat.competitionId,
            categoryId,
            team1Id: t1 || allTeams[0].id, // dummy if needed
            team2Id: t2 || allTeams[0].id,
            bracketRound: round,
            bracketPosition: pos,
            bracketType: 'main',
            status: t1 && t2 ? 'pending' : (t1 || t2 ? 'bye' : 'cancelled'),
            winnerToMatchId: winnerToTeamMatchId,
            winnerToSlot,
          });

          // Create individual matches for this team match (one per weight slot)
          if (t1 && t2) {
            for (let slotIdx = 0; slotIdx < slots.length; slotIdx++) {
              const indMatchId = nanoid();
              const team1Members = await db.select().from(teamMembers)
                .where(and(eq(teamMembers.teamId, t1), eq(teamMembers.weightSlot, slots[slotIdx]))).all();
              const team2Members = await db.select().from(teamMembers)
                .where(and(eq(teamMembers.teamId, t2), eq(teamMembers.weightSlot, slots[slotIdx]))).all();

              const c1 = team1Members.find(m => m.position === 1)?.competitorId || null;
              const c2 = team2Members.find(m => m.position === 1)?.competitorId || null;

              await db.insert(matches).values({
                id: indMatchId,
                competitionId: cat.competitionId,
                categoryId,
                bracketRound: round,
                bracketPosition: pos,
                bracketType: 'main',
                competitor1Id: c1,
                competitor2Id: c2,
                status: 'pending',
                teamMatchId: tmId,
                teamMatchOrder: slotIdx + 1,
              });
            }
          }

          created.push(tmId);
        }
      }

      return { teamMatchCount: created.length, teamMatches: created, slots };
    }
  );

  // Get team matches with their individual matches
  fastify.get<{ Querystring: { categoryId: string } }>('/matches', async (request) => {
    const { categoryId } = request.query;
    const teamMatchesList = await db.select().from(teamMatches).where(eq(teamMatches.categoryId, categoryId)).all();

    return await Promise.all(teamMatchesList.map(async tm => {
      const team1 = await db.select().from(teams).where(eq(teams.id, tm.team1Id)).get();
      const team2 = await db.select().from(teams).where(eq(teams.id, tm.team2Id)).get();
      const indMatches = await db.select().from(matches).where(eq(matches.teamMatchId, tm.id)).all();
      return { ...tm, team1, team2, individualMatches: indMatches };
    }));
  });

  // Update team match score after individual match result
  fastify.post<{ Params: { teamMatchId: string }; Body: { team1Wins: number; team2Wins: number } }>(
    '/matches/:teamMatchId/update',
    async (request, reply) => {
      const { teamMatchId } = request.params;
      const { team1Wins, team2Wins } = request.body as any;

      const tm = await db.select().from(teamMatches).where(eq(teamMatches.id, teamMatchId)).get();
      if (!tm) return reply.status(404).send({ error: 'Team match not found' });

      let winnerTeamId = null;
      let status = 'in_progress';

      // Get all individual matches
      const allInd = await db.select().from(matches).where(eq(matches.teamMatchId, teamMatchId)).all();
      const totalSlots = allInd.length;

      // Team match ends if one team has more than half wins
      if (team1Wins > totalSlots / 2) {
        winnerTeamId = tm.team1Id;
        status = 'finished';
      } else if (team2Wins > totalSlots / 2) {
        winnerTeamId = tm.team2Id;
        status = 'finished';
      }

      await db.update(teamMatches).set({
        team1Wins, team2Wins, winnerTeamId, status,
        finishedAt: status === 'finished' ? new Date().toISOString() : null,
      }).where(eq(teamMatches.id, teamMatchId));

      // Advance winner to next round if finished
      if (winnerTeamId && tm.winnerToMatchId) {
        const update: any = {};
        if (tm.winnerToSlot === 1) update.team1Id = winnerTeamId;
        else update.team2Id = winnerTeamId;
        await db.update(teamMatches).set(update).where(eq(teamMatches.id, tm.winnerToMatchId));
      }

      return { team1Wins, team2Wins, winnerTeamId, status };
    }
  );
};
