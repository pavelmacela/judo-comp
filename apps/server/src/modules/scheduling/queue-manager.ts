import { db } from '../../db/client.js';
import { tatamiQueue, matches, tatamis, categories, competitors, clubs } from '@judo-comp/db-schema';
import { eq, and, asc } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { wsHub } from '../../ws/hub.js';
import type { QueuedFight, ServerQueueSnapshot } from '@judo-comp/shared';

class QueueManager {
  assignMatchToTatami(matchId: string, tatamiId: string, position?: number) {
    const tatami = db.select().from(tatamis).where(eq(tatamis.id, tatamiId)).get();
    if (!tatami) throw new Error('Tatami not found');

    const existingQueue = db.select().from(tatamiQueue)
      .where(eq(tatamiQueue.tatamiId, tatamiId))
      .all();

    const queuePosition = position ?? (existingQueue.length + 1);

    db.insert(tatamiQueue).values({
      id: nanoid(),
      tatamiId,
      matchId,
      queuePosition,
      called: false,
      createdAt: new Date().toISOString(),
    }).run();

    db.update(matches).set({ tatamiId, tatamiOrder: queuePosition, updatedAt: new Date().toISOString() })
      .where(eq(matches.id, matchId)).run();

    this.broadcastQueueUpdate(tatami.tatamiNumber);
  }

  assignCategoryToTatami(categoryId: string, tatamiId: string) {
    const categoryMatches = db.select().from(matches)
      .where(and(eq(matches.categoryId, categoryId), eq(matches.status, 'pending')))
      .all()
      .filter(m => m.competitor1Id && m.competitor2Id);

    for (const match of categoryMatches) {
      this.assignMatchToTatami(match.id, tatamiId);
    }
  }

  advanceQueue(tatamiNumber: number) {
    const tatami = db.select().from(tatamis).where(eq(tatamis.tatamiNumber, tatamiNumber)).get();
    if (!tatami) return;

    // Remove completed matches from queue
    const queue = db.select().from(tatamiQueue)
      .where(eq(tatamiQueue.tatamiId, tatami.id))
      .all();

    for (const item of queue) {
      const match = db.select().from(matches).where(eq(matches.id, item.matchId)).get();
      if (match && (match.status === 'finished' || match.status === 'cancelled' || match.status === 'bye')) {
        db.delete(tatamiQueue).where(eq(tatamiQueue.id, item.id)).run();
      }
    }

    // Reorder remaining
    const remaining = db.select().from(tatamiQueue)
      .where(eq(tatamiQueue.tatamiId, tatami.id))
      .all()
      .sort((a, b) => a.queuePosition - b.queuePosition);

    for (let i = 0; i < remaining.length; i++) {
      db.update(tatamiQueue).set({ queuePosition: i + 1 })
        .where(eq(tatamiQueue.id, remaining[i].id)).run();
    }

    this.broadcastQueueUpdate(tatamiNumber);
  }

  reorderQueue(tatamiNumber: number, matchIds: string[]) {
    const tatami = db.select().from(tatamis).where(eq(tatamis.tatamiNumber, tatamiNumber)).get();
    if (!tatami) return;

    for (let i = 0; i < matchIds.length; i++) {
      db.update(tatamiQueue).set({ queuePosition: i + 1 })
        .where(and(eq(tatamiQueue.tatamiId, tatami.id), eq(tatamiQueue.matchId, matchIds[i])))
        .run();
    }

    this.broadcastQueueUpdate(tatamiNumber);
  }

  getQueueSnapshot(tatamiNumber: number): ServerQueueSnapshot['payload'] {
    const fights = this.getQueueForTatami(tatamiNumber);
    const currentFight = fights.find(f => f.status === 'active') || null;
    return { tatamiId: tatamiNumber, fights, currentFight };
  }

  getQueueForTatami(tatamiNumber: number): QueuedFight[] {
    const tatami = db.select().from(tatamis).where(eq(tatamis.tatamiNumber, tatamiNumber)).get();
    if (!tatami) return [];

    const queueItems = db.select().from(tatamiQueue)
      .where(eq(tatamiQueue.tatamiId, tatami.id))
      .all()
      .sort((a, b) => a.queuePosition - b.queuePosition);

    return queueItems.map((item, idx) => {
      const match = db.select().from(matches).where(eq(matches.id, item.matchId)).get();
      if (!match) return null;

      const category = db.select().from(categories).where(eq(categories.id, match.categoryId)).get();

      const white = match.competitor1Id ? this.getCompetitorDisplay(match.competitor1Id) : null;
      const blue = match.competitor2Id ? this.getCompetitorDisplay(match.competitor2Id) : null;

      let status: QueuedFight['status'] = 'pending';
      if (match.status === 'in_progress') status = 'active';
      else if (match.status === 'finished') status = 'completed';
      else if (item.called) status = 'on_deck';

      return {
        fightId: match.id,
        matchId: match.id,
        orderIndex: item.queuePosition,
        categoryName: category?.name || 'Unknown',
        categoryId: match.categoryId,
        round: `R${match.bracketRound || 1}`,
        white,
        blue,
        status,
      } satisfies QueuedFight;
    }).filter(Boolean) as QueuedFight[];
  }

  private getCompetitorDisplay(competitorId: string) {
    const comp = db.select().from(competitors).where(eq(competitors.id, competitorId)).get();
    if (!comp) return null;

    const club = comp.clubId ? db.select().from(clubs).where(eq(clubs.id, comp.clubId)).get() : null;

    return {
      competitorId: comp.id,
      name: `${comp.lastName.toUpperCase()}, ${comp.firstName}`,
      club: club?.abbreviation || club?.name || '',
      country: comp.country,
    };
  }

  private broadcastQueueUpdate(tatamiNumber: number) {
    const fights = this.getQueueForTatami(tatamiNumber);
    wsHub.broadcast(`tatami:${tatamiNumber}`, {
      type: 'QUEUE_UPDATE',
      payload: { tatamiId: tatamiNumber, fights },
    }, tatamiNumber);
  }
}

export const queueManager = new QueueManager();
