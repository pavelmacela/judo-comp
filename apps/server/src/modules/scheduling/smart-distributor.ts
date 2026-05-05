import { db } from '../../db/client.js';
import { matches, tatamis, tatamiQueue, categories, competitionRegistrations } from '@judo-comp/db-schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export interface DistributionConfig {
  competitionId: string;
  minRestSeconds: number;       // Minimum seconds between same competitor fights (default 600 = 10 min)
  avgMatchSeconds: number;      // Average match duration estimate (default 240)
  transitionSeconds: number;    // Time between fights on same tatami (default 30)
  preferKeepCategoryTogether: boolean; // Try to keep all matches of a category on same tatami
}

interface ScheduledMatch {
  matchId: string;
  categoryId: string;
  competitor1Id: string | null;
  competitor2Id: string | null;
  bracketRound: number;
  scheduledTatamiId: string;
  scheduledStartTime: number; // seconds from start
}

/**
 * Smart distribution algorithm:
 * 1. Group matches by category
 * 2. Sort categories by size (larger first to balance better)
 * 3. Assign categories to tatamis in round-robin order while balancing total fight count
 * 4. Within each tatami, order rounds: do all R1 first, then R2, etc.
 * 5. Calculate scheduled time for each fight
 * 6. Detect rest violations and reorder if needed
 * 7. If a competitor would fight too soon, swap with another fight
 */
export async function distributeMatches(config: DistributionConfig) {
  const { competitionId, minRestSeconds, avgMatchSeconds, transitionSeconds, preferKeepCategoryTogether } = config;

  // 1. Get all tatamis
  const allTatamis = await db.select().from(tatamis)
    .where(eq(tatamis.competitionId, competitionId)).all();
  if (allTatamis.length === 0) throw new Error('No hay tatamis configurados');

  // 2. Get all pending matches per category
  const allMatches = await db.select().from(matches)
    .where(and(eq(matches.competitionId, competitionId), eq(matches.status, 'pending'))).all();

  // 3. Group by category
  const categoryGroups = new Map<string, typeof allMatches>();
  for (const m of allMatches) {
    if (!categoryGroups.has(m.categoryId)) categoryGroups.set(m.categoryId, []);
    categoryGroups.get(m.categoryId)!.push(m);
  }

  // 4. Sort categories by size (descending)
  const sortedCategoryIds = [...categoryGroups.keys()].sort((a, b) =>
    (categoryGroups.get(b)?.length || 0) - (categoryGroups.get(a)?.length || 0)
  );

  // 5. Tatami load tracking
  const tatamiFightCount = new Map<string, number>();
  const tatamiSchedule = new Map<string, ScheduledMatch[]>();
  for (const t of allTatamis) {
    tatamiFightCount.set(t.id, 0);
    tatamiSchedule.set(t.id, []);
  }

  // 6. Assign categories to tatamis (round-robin, balanced by current load)
  for (const catId of sortedCategoryIds) {
    const catMatches = categoryGroups.get(catId)!;

    // Find tatami with least fights
    const targetTatami = [...tatamiFightCount.entries()]
      .sort((a, b) => a[1] - b[1])[0][0];

    // Sort matches within category: by round (lowest first), then position
    const sortedMatches = catMatches.sort((a, b) => {
      if ((a.bracketRound || 0) !== (b.bracketRound || 0)) {
        return (a.bracketRound || 0) - (b.bracketRound || 0);
      }
      return (a.bracketPosition || 0) - (b.bracketPosition || 0);
    });

    for (const m of sortedMatches) {
      tatamiSchedule.get(targetTatami)!.push({
        matchId: m.id,
        categoryId: m.categoryId,
        competitor1Id: m.competitor1Id,
        competitor2Id: m.competitor2Id,
        bracketRound: m.bracketRound || 0,
        scheduledTatamiId: targetTatami,
        scheduledStartTime: 0,
      });
      tatamiFightCount.set(targetTatami, (tatamiFightCount.get(targetTatami) || 0) + 1);
    }
  }

  // 7. Calculate scheduled times and detect rest violations
  const competitorLastFight = new Map<string, { tatamiId: string; endTime: number }>();
  const conflicts: { matchId: string; competitorId: string; restSecondsViolated: number }[] = [];

  for (const [tatamiId, schedule] of tatamiSchedule.entries()) {
    let currentTime = 0;
    for (const m of schedule) {
      const matchDuration = avgMatchSeconds + transitionSeconds;
      m.scheduledStartTime = currentTime;
      const endTime = currentTime + matchDuration;

      // Check rest constraints for both competitors
      for (const cId of [m.competitor1Id, m.competitor2Id]) {
        if (!cId) continue;
        const last = competitorLastFight.get(cId);
        if (last && (currentTime - last.endTime) < minRestSeconds) {
          conflicts.push({
            matchId: m.matchId,
            competitorId: cId,
            restSecondsViolated: minRestSeconds - (currentTime - last.endTime),
          });
        }
        competitorLastFight.set(cId, { tatamiId, endTime });
      }

      currentTime = endTime;
    }
  }

  // 8. Resolve conflicts by reordering within tatami when possible
  for (const conflict of conflicts) {
    const tatamiId = [...tatamiSchedule.entries()].find(([_, sched]) =>
      sched.some(m => m.matchId === conflict.matchId)
    )?.[0];
    if (!tatamiId) continue;

    const schedule = tatamiSchedule.get(tatamiId)!;
    const conflictIdx = schedule.findIndex(m => m.matchId === conflict.matchId);

    // Try to swap with a later fight that doesn't have the same competitor
    for (let i = conflictIdx + 1; i < schedule.length; i++) {
      const candidate = schedule[i];
      if (candidate.competitor1Id !== conflict.competitorId &&
          candidate.competitor2Id !== conflict.competitorId) {
        // Swap
        [schedule[conflictIdx], schedule[i]] = [schedule[i], schedule[conflictIdx]];
        break;
      }
    }
  }

  // 9. Recalculate times after reordering
  for (const schedule of tatamiSchedule.values()) {
    let currentTime = 0;
    for (const m of schedule) {
      m.scheduledStartTime = currentTime;
      currentTime += avgMatchSeconds + transitionSeconds;
    }
  }

  // 10. Apply to database: update tatamiQueue
  await db.delete(tatamiQueue);

  for (const [tatamiId, schedule] of tatamiSchedule.entries()) {
    for (let i = 0; i < schedule.length; i++) {
      const m = schedule[i];
      await db.insert(tatamiQueue).values({
        id: nanoid(),
        tatamiId,
        matchId: m.matchId,
        queuePosition: i + 1,
        called: false,
      });
      await db.update(matches).set({ tatamiId, tatamiOrder: i + 1 })
        .where(eq(matches.id, m.matchId));
    }
  }

  // 11. Calculate stats
  const stats = [];
  for (const [tatamiId, schedule] of tatamiSchedule.entries()) {
    const tatami = allTatamis.find(t => t.id === tatamiId);
    const totalSeconds = schedule.length * (avgMatchSeconds + transitionSeconds);
    stats.push({
      tatamiNumber: tatami?.tatamiNumber,
      matchCount: schedule.length,
      estimatedDurationSeconds: totalSeconds,
      estimatedDurationFormatted: `${Math.floor(totalSeconds / 3600)}h ${Math.floor((totalSeconds % 3600) / 60)}m`,
    });
  }

  return {
    success: true,
    totalMatches: allMatches.length,
    tatamiCount: allTatamis.length,
    conflictsFound: conflicts.length,
    stats,
    averageMatchesPerTatami: Math.round(allMatches.length / allTatamis.length),
    estimatedTournamentDuration: Math.max(...stats.map(s => s.estimatedDurationSeconds)),
  };
}
