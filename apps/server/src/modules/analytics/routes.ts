import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { matches, tatamis, tatamiQueue, categories, competitors } from '@judo-comp/db-schema';
import { eq, and } from 'drizzle-orm';

export const analyticsRoutes: FastifyPluginAsync = async (fastify) => {
  // Detect overlaps: same competitor in 2 different tatamis at the same time
  fastify.get<{ Querystring: { competitionId: string } }>(
    '/overlaps',
    async (request) => {
      const { competitionId } = request.query;
      const allMatches = await db.select().from(matches)
        .where(eq(matches.competitionId, competitionId)).all();

      const queueItems = await db.select().from(tatamiQueue).all();
      const matchToTatami = new Map<string, string>();
      for (const q of queueItems) matchToTatami.set(q.matchId, q.tatamiId);

      // For each competitor, find pending/active matches in different tatamis
      const competitorMatches = new Map<string, { matchId: string; tatamiId: string }[]>();
      for (const m of allMatches) {
        if (m.status !== 'pending' && m.status !== 'active' && m.status !== 'called') continue;
        const tid = matchToTatami.get(m.id);
        if (!tid) continue;

        for (const cid of [m.competitor1Id, m.competitor2Id]) {
          if (!cid) continue;
          if (!competitorMatches.has(cid)) competitorMatches.set(cid, []);
          competitorMatches.get(cid)!.push({ matchId: m.id, tatamiId: tid });
        }
      }

      const overlaps: any[] = [];
      for (const [cid, mlist] of competitorMatches.entries()) {
        const tatamiIds = new Set(mlist.map(m => m.tatamiId));
        if (tatamiIds.size > 1) {
          const comp = await db.select().from(competitors).where(eq(competitors.id, cid)).get();
          overlaps.push({
            competitor: comp,
            matchCount: mlist.length,
            tatamis: [...tatamiIds],
            matches: mlist,
          });
        }
      }

      return { overlaps };
    }
  );

  // Predict tournament duration based on completed matches and pending
  fastify.get<{ Querystring: { competitionId: string } }>(
    '/predict-duration',
    async (request) => {
      const { competitionId } = request.query;
      const allMatches = await db.select().from(matches)
        .where(eq(matches.competitionId, competitionId)).all();

      const finished = allMatches.filter(m => m.status === 'finished' && m.durationSeconds);
      const pending = allMatches.filter(m => m.status === 'pending' || m.status === 'called');
      const inProgress = allMatches.filter(m => m.status === 'in_progress');

      const avgDuration = finished.length > 0
        ? finished.reduce((sum, m) => sum + (m.durationSeconds || 0), 0) / finished.length
        : 180; // default 3 min

      const transitionTime = 30; // 30s between fights
      const matchesByTatami = new Map<string, number>();
      const allTatamis = await db.select().from(tatamis)
        .where(eq(tatamis.competitionId, competitionId)).all();
      for (const t of allTatamis) matchesByTatami.set(t.id, 0);
      for (const m of pending) {
        if (m.tatamiId) matchesByTatami.set(m.tatamiId, (matchesByTatami.get(m.tatamiId) || 0) + 1);
      }

      // Time to finish = max queue length per tatami * (avg duration + transition)
      const maxQueueLen = Math.max(...matchesByTatami.values(), 0);
      const remainingSeconds = maxQueueLen * (avgDuration + transitionTime);

      return {
        finishedCount: finished.length,
        pendingCount: pending.length,
        inProgressCount: inProgress.length,
        avgDurationSeconds: Math.round(avgDuration),
        avgDurationFormatted: `${Math.floor(avgDuration / 60)}:${String(Math.floor(avgDuration % 60)).padStart(2, '0')}`,
        estimatedRemainingSeconds: Math.round(remainingSeconds),
        estimatedRemainingFormatted: `${Math.floor(remainingSeconds / 3600)}h ${Math.floor((remainingSeconds % 3600) / 60)}m`,
        estimatedFinishTime: new Date(Date.now() + remainingSeconds * 1000).toISOString(),
        matchesPerTatami: Object.fromEntries(matchesByTatami),
      };
    }
  );

  // AI tatami balancer: suggest reassignments to balance load
  fastify.get<{ Querystring: { competitionId: string } }>(
    '/suggest-rebalance',
    async (request) => {
      const { competitionId } = request.query;
      const allTatamis = await db.select().from(tatamis)
        .where(eq(tatamis.competitionId, competitionId)).all();

      const tatamiLoad = new Map<string, { tatami: any; pendingCount: number }>();
      for (const t of allTatamis) {
        const pendingMatches = await db.select().from(matches).where(
          and(eq(matches.tatamiId, t.id), eq(matches.status, 'pending'))
        ).all();
        tatamiLoad.set(t.id, { tatami: t, pendingCount: pendingMatches.length });
      }

      const loads = [...tatamiLoad.values()];
      const avg = loads.reduce((s, l) => s + l.pendingCount, 0) / loads.length;
      const variance = loads.reduce((s, l) => s + (l.pendingCount - avg) ** 2, 0) / loads.length;

      const overloaded = loads.filter(l => l.pendingCount > avg + 3);
      const underloaded = loads.filter(l => l.pendingCount < avg - 3);

      const suggestions: any[] = [];
      for (const over of overloaded) {
        const target = underloaded.find(u => u.pendingCount < avg);
        if (!target) continue;

        const moveCount = Math.floor((over.pendingCount - target.pendingCount) / 2);
        suggestions.push({
          fromTatami: over.tatami.tatamiNumber,
          toTatami: target.tatami.tatamiNumber,
          fromCount: over.pendingCount,
          toCount: target.pendingCount,
          suggestedMoveCount: moveCount,
        });
      }

      return {
        balanced: variance < 4,
        averageLoad: Math.round(avg),
        variance: Math.round(variance),
        loads: loads.map(l => ({
          tatamiNumber: l.tatami.tatamiNumber,
          pendingCount: l.pendingCount,
          deviation: l.pendingCount - avg,
        })),
        suggestions,
      };
    }
  );

  // Detect data quality issues
  fastify.get<{ Querystring: { competitionId: string } }>(
    '/data-quality',
    async (request) => {
      const { competitionId } = request.query;
      const issues: { type: string; severity: 'error' | 'warning' | 'info'; message: string; entityId?: string }[] = [];

      // Find competitors without categories
      const allCompetitors = await db.select().from(competitors).all();
      for (const c of allCompetitors) {
        if (!c.dateOfBirth) {
          issues.push({ type: 'missing_birthdate', severity: 'warning', message: `${c.lastName}, ${c.firstName}: sin fecha de nacimiento`, entityId: c.id });
        }
        if (!c.weightKg) {
          issues.push({ type: 'missing_weight', severity: 'warning', message: `${c.lastName}, ${c.firstName}: sin peso registrado`, entityId: c.id });
        }
        if (c.licenseValidUntil && new Date(c.licenseValidUntil) < new Date()) {
          issues.push({ type: 'expired_license', severity: 'error', message: `${c.lastName}, ${c.firstName}: licencia caducada`, entityId: c.id });
        }
      }

      return { issues, count: issues.length };
    }
  );
};
