import { db } from '../../db/client.js';
import { matches, matchLiveState, matchScoreEvents, tatamis, tatamiQueue } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { wsHub } from '../../ws/hub.js';
import { advanceWinner } from '../brackets/engine.js';
import { queueManager } from '../scheduling/queue-manager.js';
import {
  createInitialLiveState,
  MAX_WAZAARI_FOR_IPPON,
  MAX_SHIDO_FOR_HANSOKU,
  OSAEKOMI_WAZAARI_SECONDS,
  OSAEKOMI_IPPON_SECONDS,
} from '@judo-comp/shared';
import type { MatchLiveState, FighterColor } from '@judo-comp/shared';

class ScoreboardManager {
  private liveStates = new Map<string, MatchLiveState>();

  handleFightAction(clientId: string, payload: { fightId: string; action: string }) {
    const { fightId, action } = payload;
    const match = db.select().from(matches).where(eq(matches.id, fightId)).get();
    if (!match) return;

    const tatamiId = match.tatamiId;

    switch (action) {
      case 'CALL': {
        db.update(matches).set({ status: 'called', updatedAt: new Date().toISOString() })
          .where(eq(matches.id, fightId)).run();
        break;
      }
      case 'START': {
        const state = createInitialLiveState(fightId);
        state.clockRunning = true;
        state.clockStartedAt = Date.now();
        this.liveStates.set(fightId, state);

        db.insert(matchLiveState).values({
          matchId: fightId,
          clockRunning: true,
          elapsedMs: 0,
          clockStartedAt: Date.now(),
          period: 'regular',
          updatedAt: new Date().toISOString(),
        }).run();

        db.update(matches).set({
          status: 'in_progress',
          startedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }).where(eq(matches.id, fightId)).run();

        if (tatamiId) {
          db.update(tatamis).set({ currentMatchId: fightId, status: 'active', updatedAt: new Date().toISOString() })
            .where(eq(tatamis.id, tatamiId)).run();
        }

        const tatami = tatamiId ? db.select().from(tatamis).where(eq(tatamis.id, tatamiId)).get() : null;
        if (tatami) {
          wsHub.broadcast(`tatami:${tatami.tatamiNumber}`, {
            type: 'FIGHT_START',
            payload: {
              fightId,
              categoryId: match.categoryId,
              categoryName: '',
              round: `R${match.bracketRound}`,
              durationMs: 240000,
              white: { competitorId: match.competitor1Id || '', name: '', club: '', country: '' },
              blue: { competitorId: match.competitor2Id || '', name: '', club: '', country: '' },
              goldenScore: false,
            },
          }, tatami.tatamiNumber);
        }

        this.logEvent(fightId, 'match_start', null, 0);
        break;
      }
      case 'END': {
        this.endFight(fightId);
        break;
      }
      case 'CANCEL': {
        db.update(matches).set({ status: 'cancelled', updatedAt: new Date().toISOString() })
          .where(eq(matches.id, fightId)).run();
        this.liveStates.delete(fightId);
        db.delete(matchLiveState).where(eq(matchLiveState.matchId, fightId)).run();
        break;
      }
    }
  }

  handleTimerAction(clientId: string, payload: { fightId: string; action: string; adjustMs?: number }) {
    const { fightId, action, adjustMs } = payload;
    const state = this.liveStates.get(fightId);
    if (!state) return;

    switch (action) {
      case 'START': {
        state.clockRunning = true;
        state.clockStartedAt = Date.now();
        this.logEvent(fightId, 'clock_start', null, state.elapsedMs);
        break;
      }
      case 'STOP': {
        if (state.clockRunning && state.clockStartedAt) {
          state.elapsedMs += Date.now() - state.clockStartedAt;
        }
        state.clockRunning = false;
        state.clockStartedAt = null;
        this.logEvent(fightId, 'clock_stop', null, state.elapsedMs);
        break;
      }
      case 'GOLDEN_SCORE': {
        state.period = 'golden_score';
        state.elapsedMs = 0;
        state.clockStartedAt = Date.now();
        state.clockRunning = true;
        this.logEvent(fightId, 'golden_score_start', null, 0);
        break;
      }
      case 'ADJUST': {
        if (adjustMs) state.elapsedMs += adjustMs;
        break;
      }
    }

    this.persistAndBroadcastState(fightId, state);
  }

  handleScoreAction(clientId: string, payload: { fightId: string; action: string; color: FighterColor; timerAtMs: number }) {
    const { fightId, action, color, timerAtMs } = payload;
    const state = this.liveStates.get(fightId);
    if (!state) return;

    const prefix = color === 'white' ? 'c1' : 'c2';

    switch (action) {
      case 'WAZAARI': {
        (state as any)[`${prefix}Wazaari`]++;
        this.logEvent(fightId, 'wazaari', color, timerAtMs);

        if ((state as any)[`${prefix}Wazaari`] >= MAX_WAZAARI_FOR_IPPON) {
          (state as any)[`${prefix}Ippon`] = 1;
          this.endFightWithWinner(fightId, state, color, 'waza_ari_awasete_ippon');
          return;
        }

        if (state.period === 'golden_score') {
          this.endFightWithWinner(fightId, state, color, 'golden_score_waza_ari');
          return;
        }
        break;
      }
      case 'IPPON': {
        (state as any)[`${prefix}Ippon`] = 1;
        this.logEvent(fightId, 'ippon', color, timerAtMs);
        this.endFightWithWinner(fightId, state, color, 'ippon');
        return;
      }
      case 'SHIDO': {
        (state as any)[`${prefix}Shido`]++;
        this.logEvent(fightId, 'shido', color, timerAtMs);

        if ((state as any)[`${prefix}Shido`] >= MAX_SHIDO_FOR_HANSOKU) {
          (state as any)[`${prefix}HansokuMake`] = true;
          const winner: FighterColor = color === 'white' ? 'blue' : 'white';
          this.endFightWithWinner(fightId, state, winner, 'hansoku_make');
          return;
        }

        if (state.period === 'golden_score') {
          const opponent: FighterColor = color === 'white' ? 'blue' : 'white';
          this.endFightWithWinner(fightId, state, opponent, 'golden_score_decision');
          return;
        }
        break;
      }
      case 'HANSOKU_MAKE': {
        (state as any)[`${prefix}HansokuMake`] = true;
        const winner: FighterColor = color === 'white' ? 'blue' : 'white';
        this.logEvent(fightId, 'hansoku_make', color, timerAtMs);
        this.endFightWithWinner(fightId, state, winner, 'hansoku_make');
        return;
      }
      case 'OSAEKOMI_START': {
        state.osaekomiActive = true;
        state.osaekomiCompetitor = color;
        state.osaekomiStartedAt = Date.now();
        state.osaekomiElapsedMs = 0;
        this.logEvent(fightId, 'osaekomi_start', color, timerAtMs);
        break;
      }
      case 'OSAEKOMI_STOP': {
        state.osaekomiActive = false;
        if (state.osaekomiStartedAt) {
          state.osaekomiElapsedMs = Date.now() - state.osaekomiStartedAt;
        }
        state.osaekomiStartedAt = null;
        this.logEvent(fightId, 'osaekomi_end', color, timerAtMs);
        break;
      }
      case 'MEDICAL_START': {
        (state as any)[`${prefix}MedicalCount`]++;
        if (state.clockRunning && state.clockStartedAt) {
          state.elapsedMs += Date.now() - state.clockStartedAt;
        }
        state.clockRunning = false;
        state.clockStartedAt = null;
        this.logEvent(fightId, 'medical_start', color, timerAtMs);
        break;
      }
      case 'MEDICAL_END': {
        this.logEvent(fightId, 'medical_end', color, timerAtMs);
        break;
      }
      case 'UNDO': {
        this.logEvent(fightId, 'undo', color, timerAtMs);
        break;
      }
    }

    this.persistAndBroadcastState(fightId, state);
  }

  getLiveState(tatamiId: number): MatchLiveState | null {
    const tatami = db.select().from(tatamis).where(eq(tatamis.tatamiNumber, tatamiId)).get();
    if (!tatami?.currentMatchId) return null;
    return this.liveStates.get(tatami.currentMatchId) || null;
  }

  private endFightWithWinner(fightId: string, state: MatchLiveState, winner: FighterColor, method: string) {
    if (state.clockRunning && state.clockStartedAt) {
      state.elapsedMs += Date.now() - state.clockStartedAt;
    }
    state.clockRunning = false;

    const match = db.select().from(matches).where(eq(matches.id, fightId)).get();
    if (!match) return;

    const winnerId = winner === 'white' ? match.competitor1Id : match.competitor2Id;

    db.update(matches).set({
      status: 'finished',
      winnerId,
      winMethod: method,
      finalScoreC1Wazaari: state.c1Wazaari,
      finalScoreC1Shido: state.c1Shido,
      finalScoreC2Wazaari: state.c2Wazaari,
      finalScoreC2Shido: state.c2Shido,
      durationSeconds: state.elapsedMs / 1000,
      goldenScoreUsed: state.period === 'golden_score',
      finishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }).where(eq(matches.id, fightId)).run();

    this.logEvent(fightId, 'match_end', winner, state.elapsedMs);

    if (winnerId) advanceWinner(fightId, winnerId);

    if (match.tatamiId) {
      db.update(tatamis).set({ currentMatchId: null, updatedAt: new Date().toISOString() })
        .where(eq(tatamis.id, match.tatamiId)).run();

      const tatami = db.select().from(tatamis).where(eq(tatamis.id, match.tatamiId)).get();
      if (tatami) {
        wsHub.broadcast(`tatami:${tatami.tatamiNumber}`, {
          type: 'FIGHT_END',
          payload: { fightId, winner, winnerCompetitorId: winnerId || '', method, finalState: state, durationMs: state.elapsedMs },
        }, tatami.tatamiNumber);

        queueManager.advanceQueue(tatami.tatamiNumber);
      }
    }

    this.liveStates.delete(fightId);
    db.delete(matchLiveState).where(eq(matchLiveState.matchId, fightId)).run();
  }

  private endFight(fightId: string) {
    const state = this.liveStates.get(fightId);
    if (!state) return;

    // Determine winner by score comparison
    let winner: FighterColor;
    if (state.c1Wazaari > state.c2Wazaari) winner = 'white';
    else if (state.c2Wazaari > state.c1Wazaari) winner = 'blue';
    else if (state.c2Shido > state.c1Shido) winner = 'white';
    else if (state.c1Shido > state.c2Shido) winner = 'blue';
    else winner = 'white'; // Default or goes to referee decision

    this.endFightWithWinner(fightId, state, winner, 'decision');
  }

  private persistAndBroadcastState(fightId: string, state: MatchLiveState) {
    this.liveStates.set(fightId, state);

    db.update(matchLiveState).set({
      clockRunning: state.clockRunning,
      elapsedMs: state.elapsedMs,
      clockStartedAt: state.clockStartedAt,
      period: state.period,
      c1Ippon: state.c1Ippon,
      c1Wazaari: state.c1Wazaari,
      c1Shido: state.c1Shido,
      c1HansokuMake: state.c1HansokuMake,
      c1MedicalCount: state.c1MedicalCount,
      c2Ippon: state.c2Ippon,
      c2Wazaari: state.c2Wazaari,
      c2Shido: state.c2Shido,
      c2HansokuMake: state.c2HansokuMake,
      c2MedicalCount: state.c2MedicalCount,
      osaekomiActive: state.osaekomiActive,
      osaekomiCompetitor: state.osaekomiCompetitor,
      osaekomiStartedAt: state.osaekomiStartedAt,
      osaekomiElapsedMs: state.osaekomiElapsedMs,
      lastAction: state.lastAction,
      lastActionAt: state.lastActionAt,
      updatedAt: new Date().toISOString(),
    }).where(eq(matchLiveState.matchId, fightId)).run();

    const match = db.select().from(matches).where(eq(matches.id, fightId)).get();
    if (match?.tatamiId) {
      const tatami = db.select().from(tatamis).where(eq(tatamis.id, match.tatamiId)).get();
      if (tatami) {
        wsHub.broadcast(`tatami:${tatami.tatamiNumber}`, {
          type: 'SCORE_UPDATE',
          payload: { fightId, state },
        }, tatami.tatamiNumber);
      }
    }
  }

  private logEvent(fightId: string, eventType: string, competitor: FighterColor | null, clockTimeMs: number) {
    db.insert(matchScoreEvents).values({
      id: nanoid(),
      matchId: fightId,
      eventType,
      competitor,
      clockTimeMs,
      createdAt: new Date().toISOString(),
    }).run();
  }
}

export const scoreboardManager = new ScoreboardManager();
