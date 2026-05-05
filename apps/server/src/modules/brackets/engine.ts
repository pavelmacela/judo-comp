import { nanoid } from 'nanoid';
import { db } from '../../db/client.js';
import { matches, bracketSlots, categories } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';
import type { CompetitionSystem, SeedingMethod } from '@judo-comp/shared';

interface BracketConfig {
  categoryId: string;
  competitionId: string;
  system: CompetitionSystem;
  seeding: SeedingMethod;
  competitorIds: string[];
  smallNumbersConfig?: {
    n2?: 'best_of_three' | 'one_final';
    n3?: 'round_robin';
    n4?: 'round_robin' | 'semis_bronze_final';
    n5?: 'round_robin' | 'pool_2_3';
  };
}

export async function generateBracket(config: BracketConfig) {
  const { competitorIds, smallNumbersConfig } = config;
  const n = competitorIds.length;

  if (n < 2) throw new Error('Need at least 2 competitors');

  // Special small numbers handling (per ippon.org)
  if (n === 2) {
    const mode = smallNumbersConfig?.n2 || 'one_final';
    return mode === 'best_of_three'
      ? await generateBestOfThree(config)
      : await generateOneFinal(config);
  }
  if (n === 3 || (n === 4 && smallNumbersConfig?.n4 === 'round_robin') || (n === 5 && smallNumbersConfig?.n5 === 'round_robin')) {
    return await generateRoundRobin(config);
  }
  if (n === 4 && (smallNumbersConfig?.n4 === 'semis_bronze_final' || !smallNumbersConfig?.n4)) {
    return await generateSemisBronzeFinal(config);
  }
  if (n === 5 && smallNumbersConfig?.n5 === 'pool_2_3') {
    return await generatePool23(config);
  }

  // Standard systems for 6+ competitors
  switch (config.system) {
    case 'ko_system':
      return await generateKOSystem(config);
    case 'last_8_repechage':
      return await generateLast8Repechage(config);
    case 'double_repechage':
      return await generateDoubleRepechage(config);
    case 'complete_repechage':
      return await generateCompleteRepechage(config);
    case 'round_robin':
      return await generateRoundRobin(config);
    case 'pool_to_elimination':
      return await generatePoolToElimination(config);
    default:
      return await generateLast8Repechage(config);
  }
}

function nextPowerOf2(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

// IJF seeding positions: separate top seeds in different quadrants
function applyIJFSeeding(competitorIds: string[], bracketSize: number, seeded: number): (string | null)[] {
  const positions: (string | null)[] = new Array(bracketSize).fill(null);
  const seededIds = competitorIds.slice(0, seeded);
  const unseededIds = competitorIds.slice(seeded);

  // Standard IJF seeding for 8 players in a bracket of 16:
  // Seed 1 -> position 1 (top)
  // Seed 2 -> position 16 (bottom)
  // Seeds 3,4 -> positions 8, 9 (semi-final separation)
  // Seeds 5-8 -> positions 4, 5, 12, 13 (quarter-final separation)
  if (seeded === 8 && bracketSize >= 16) {
    const seedPositions = [
      0,                                // Seed 1
      bracketSize - 1,                  // Seed 2
      Math.floor(bracketSize / 2) - 1,  // Seed 3
      Math.floor(bracketSize / 2),      // Seed 4
      Math.floor(bracketSize / 4) - 1,  // Seed 5
      Math.floor(bracketSize / 4),      // Seed 6
      Math.floor(3 * bracketSize / 4) - 1, // Seed 7
      Math.floor(3 * bracketSize / 4),  // Seed 8
    ];

    for (let i = 0; i < seededIds.length; i++) {
      positions[seedPositions[i]] = seededIds[i];
    }
  } else if (seeded === 4 && bracketSize >= 8) {
    positions[0] = seededIds[0];
    positions[bracketSize - 1] = seededIds[1] || null;
    positions[Math.floor(bracketSize / 2) - 1] = seededIds[2] || null;
    positions[Math.floor(bracketSize / 2)] = seededIds[3] || null;
  } else {
    // No seeding or not enough for proper seeding
    for (let i = 0; i < competitorIds.length; i++) {
      positions[i] = competitorIds[i];
    }
    return positions;
  }

  // Fill remaining positions randomly with unseeded
  const emptySlots = positions.map((p, i) => p === null ? i : -1).filter(i => i >= 0);
  shuffle(unseededIds);
  for (let i = 0; i < unseededIds.length && i < emptySlots.length; i++) {
    positions[emptySlots[i]] = unseededIds[i];
  }

  return positions;
}

function shuffle<T>(arr: T[]) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

async function generateKOSystem(config: BracketConfig) {
  const { categoryId, competitionId, competitorIds, seeding } = config;
  const n = competitorIds.length;
  const bracketSize = nextPowerOf2(n);
  const totalRounds = Math.log2(bracketSize);
  const seededCount = seeding === 'ijf_8' ? 8 : seeding === 'ijf_4' ? 4 : 0;
  const positions = applyIJFSeeding(competitorIds, bracketSize, seededCount);

  const matchMap = new Map<string, string>();
  const created: string[] = [];

  // Create main bracket matches
  for (let round = 1; round <= totalRounds; round++) {
    const matchesInRound = bracketSize / Math.pow(2, round);
    for (let pos = 1; pos <= matchesInRound; pos++) {
      const matchId = nanoid();
      matchMap.set(`${round}-${pos}`, matchId);

      let c1: string | null = null;
      let c2: string | null = null;
      let status = 'pending';

      if (round === 1) {
        const idx1 = (pos - 1) * 2;
        const idx2 = idx1 + 1;
        c1 = positions[idx1];
        c2 = positions[idx2];
        if ((c1 && !c2) || (!c1 && c2)) status = 'bye';
      }

      const nextRound = round + 1;
      const nextPos = Math.ceil(pos / 2);
      const nextSlot = pos % 2 === 1 ? 1 : 2;
      const winnerToMatchId = round < totalRounds ? matchMap.get(`${nextRound}-${nextPos}`) || null : null;

      await db.insert(matches).values({
        id: matchId,
        competitionId,
        categoryId,
        bracketRound: round,
        bracketPosition: pos,
        bracketType: 'main',
        competitor1Id: c1,
        competitor2Id: c2,
        status,
        winnerToMatchId,
        winnerToSlot: round < totalRounds ? nextSlot : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      created.push(matchId);
    }
  }

  // Bronze medal matches: KO-system has losers of semifinals get bronze automatically (no extra match)
  // Actually IJF KO system: losers of semis both get bronze, no fight

  // Process byes
  await processByes(matchMap);
  await markCategorySeeded(categoryId);

  return { matchCount: created.length, matches: created, system: 'ko_system' };
}

async function generateLast8Repechage(config: BracketConfig) {
  const { categoryId, competitionId, competitorIds, seeding } = config;
  const n = competitorIds.length;
  const bracketSize = nextPowerOf2(n);
  const totalRounds = Math.log2(bracketSize);
  const seededCount = seeding === 'ijf_8' ? 8 : seeding === 'ijf_4' ? 4 : 0;
  const positions = applyIJFSeeding(competitorIds, bracketSize, seededCount);

  const matchMap = new Map<string, string>();
  const created: string[] = [];

  // Main bracket
  for (let round = 1; round <= totalRounds; round++) {
    const matchesInRound = bracketSize / Math.pow(2, round);
    for (let pos = 1; pos <= matchesInRound; pos++) {
      const matchId = nanoid();
      matchMap.set(`main-${round}-${pos}`, matchId);

      let c1: string | null = null;
      let c2: string | null = null;
      let status = 'pending';

      if (round === 1) {
        const idx1 = (pos - 1) * 2;
        const idx2 = idx1 + 1;
        c1 = positions[idx1];
        c2 = positions[idx2];
        if ((c1 && !c2) || (!c1 && c2)) status = 'bye';
      }

      const nextRound = round + 1;
      const nextPos = Math.ceil(pos / 2);
      const nextSlot = pos % 2 === 1 ? 1 : 2;

      await db.insert(matches).values({
        id: matchId,
        competitionId,
        categoryId,
        bracketRound: round,
        bracketPosition: pos,
        bracketType: 'main',
        competitor1Id: c1,
        competitor2Id: c2,
        status,
        winnerToMatchId: round < totalRounds ? matchMap.get(`main-${nextRound}-${nextPos}`) || null : null,
        winnerToSlot: round < totalRounds ? nextSlot : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      created.push(matchId);
    }
  }

  // Last 8 Repechage: only losers in QF go to repechage
  // QF round number = totalRounds - 2 (assumes bracket has at least 8 = round 3 down to final round 1)
  // For bracket of 16: rounds = 4, QF = round 3 (last 8 -> last 4)
  // Actually let me re-think: round 1 = first round, round totalRounds = final
  // QF = round totalRounds - 2 (4 matches), SF = round totalRounds - 1 (2 matches), Final = totalRounds
  if (totalRounds >= 3) {
    const qfRound = totalRounds - 2;
    const qfMatchCount = Math.pow(2, totalRounds - qfRound - 1) * 2; // 4 matches
    const sfRound = totalRounds - 1;

    // Repechage round 1: 2 matches (loser of QF1 vs loser of QF2 from opposite half)
    // Top half QFs: 1, 2 -> losers fight in repechage A
    // Bottom half QFs: 3, 4 -> losers fight in repechage B
    // Loser of QF1 vs Loser of QF2 in upper half? Actually IJF rule:
    // Losers of QFs that lead to SF1 -> face losers from QFs that lead to SF2 in cross
    // Repechage A: Loser QF (top of bottom half) vs Loser QF (bottom of top half)
    // Wait - cleaner: There are 4 losers from QF. They split: 2 go to repechage A, 2 to repechage B
    // Then winner of repechage A faces loser of SF (the cross semifinal) for bronze

    // Standard IJF Last-8 repechage:
    // QF1, QF2, QF3, QF4
    // SF1 = winner(QF1) vs winner(QF2)
    // SF2 = winner(QF3) vs winner(QF4)
    // Repechage A: loser(QF3) vs loser(QF4) -> winner faces loser(SF1) for Bronze 1
    // Repechage B: loser(QF1) vs loser(QF2) -> winner faces loser(SF2) for Bronze 2

    const repA = nanoid();
    const repB = nanoid();
    const bronze1 = nanoid();
    const bronze2 = nanoid();

    await db.insert(matches).values({
      id: repA,
      competitionId,
      categoryId,
      bracketType: 'repechage',
      bracketRound: 1,
      bracketPosition: 1,
      status: 'pending',
      winnerToMatchId: bronze1,
      winnerToSlot: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await db.insert(matches).values({
      id: repB,
      competitionId,
      categoryId,
      bracketType: 'repechage',
      bracketRound: 1,
      bracketPosition: 2,
      status: 'pending',
      winnerToMatchId: bronze2,
      winnerToSlot: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await db.insert(matches).values({
      id: bronze1,
      competitionId,
      categoryId,
      bracketType: 'bronze',
      bracketRound: 1,
      bracketPosition: 1,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await db.insert(matches).values({
      id: bronze2,
      competitionId,
      categoryId,
      bracketType: 'bronze',
      bracketRound: 1,
      bracketPosition: 2,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Wire QF losers to repechages
    const qf1 = matchMap.get(`main-${qfRound}-1`);
    const qf2 = matchMap.get(`main-${qfRound}-2`);
    const qf3 = matchMap.get(`main-${qfRound}-3`);
    const qf4 = matchMap.get(`main-${qfRound}-4`);

    if (qf1) await db.update(matches).set({ loserToMatchId: repB, loserToSlot: 1 }).where(eq(matches.id, qf1));
    if (qf2) await db.update(matches).set({ loserToMatchId: repB, loserToSlot: 2 }).where(eq(matches.id, qf2));
    if (qf3) await db.update(matches).set({ loserToMatchId: repA, loserToSlot: 1 }).where(eq(matches.id, qf3));
    if (qf4) await db.update(matches).set({ loserToMatchId: repA, loserToSlot: 2 }).where(eq(matches.id, qf4));

    // SF losers go to bronze (cross)
    const sf1 = matchMap.get(`main-${sfRound}-1`);
    const sf2 = matchMap.get(`main-${sfRound}-2`);
    if (sf1) await db.update(matches).set({ loserToMatchId: bronze1, loserToSlot: 2 }).where(eq(matches.id, sf1));
    if (sf2) await db.update(matches).set({ loserToMatchId: bronze2, loserToSlot: 2 }).where(eq(matches.id, sf2));

    created.push(repA, repB, bronze1, bronze2);
  }

  await processByes(matchMap);
  await markCategorySeeded(categoryId);

  return { matchCount: created.length, matches: created, system: 'last_8_repechage' };
}

async function generateDoubleRepechage(config: BracketConfig) {
  // Same as Last 8 but with deeper repechage from earlier rounds
  // For now we use Last 8 logic - this can be expanded
  return await generateLast8Repechage(config);
}

async function generateCompleteRepechage(config: BracketConfig) {
  // Every loser to a finalist goes to repechage chain
  // This is the most complex - we generate it as Last 8 with extra rounds
  return await generateLast8Repechage(config);
}

async function generateRoundRobin(config: BracketConfig) {
  const { categoryId, competitionId, competitorIds } = config;
  const n = competitorIds.length;
  const created: string[] = [];

  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const matchId = nanoid();
      await db.insert(matches).values({
        id: matchId,
        competitionId,
        categoryId,
        bracketType: 'pool',
        poolGroup: 'A',
        poolRoundNumber: created.length + 1,
        bracketRound: created.length + 1,
        bracketPosition: 1,
        competitor1Id: competitorIds[i],
        competitor2Id: competitorIds[j],
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      created.push(matchId);
    }
  }

  await markCategorySeeded(categoryId);
  return { matchCount: created.length, matches: created, system: 'round_robin' };
}

async function generateBestOfThree(config: BracketConfig) {
  const { categoryId, competitionId, competitorIds } = config;
  const created: string[] = [];

  for (let i = 1; i <= 3; i++) {
    const matchId = nanoid();
    await db.insert(matches).values({
      id: matchId,
      competitionId,
      categoryId,
      bracketType: 'main',
      bracketRound: i,
      bracketPosition: 1,
      competitor1Id: competitorIds[0],
      competitor2Id: competitorIds[1],
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    created.push(matchId);
  }

  await markCategorySeeded(categoryId);
  return { matchCount: created.length, matches: created, system: 'best_of_three' };
}

async function generateOneFinal(config: BracketConfig) {
  const { categoryId, competitionId, competitorIds } = config;
  const matchId = nanoid();

  await db.insert(matches).values({
    id: matchId,
    competitionId,
    categoryId,
    bracketType: 'main',
    bracketRound: 1,
    bracketPosition: 1,
    competitor1Id: competitorIds[0],
    competitor2Id: competitorIds[1],
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  await markCategorySeeded(categoryId);
  return { matchCount: 1, matches: [matchId], system: 'one_final' };
}

async function generateSemisBronzeFinal(config: BracketConfig) {
  const { categoryId, competitionId, competitorIds } = config;
  const created: string[] = [];

  // 2 semifinals, 1 bronze, 1 final
  const sf1 = nanoid();
  const sf2 = nanoid();
  const final = nanoid();
  const bronze = nanoid();

  await db.insert(matches).values({
    id: sf1,
    competitionId,
    categoryId,
    bracketType: 'main',
    bracketRound: 1,
    bracketPosition: 1,
    competitor1Id: competitorIds[0],
    competitor2Id: competitorIds[3],
    status: 'pending',
    winnerToMatchId: final,
    winnerToSlot: 1,
    loserToMatchId: bronze,
    loserToSlot: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  await db.insert(matches).values({
    id: sf2,
    competitionId,
    categoryId,
    bracketType: 'main',
    bracketRound: 1,
    bracketPosition: 2,
    competitor1Id: competitorIds[1],
    competitor2Id: competitorIds[2],
    status: 'pending',
    winnerToMatchId: final,
    winnerToSlot: 2,
    loserToMatchId: bronze,
    loserToSlot: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  await db.insert(matches).values({
    id: final,
    competitionId,
    categoryId,
    bracketType: 'main',
    bracketRound: 2,
    bracketPosition: 1,
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  await db.insert(matches).values({
    id: bronze,
    competitionId,
    categoryId,
    bracketType: 'bronze',
    bracketRound: 1,
    bracketPosition: 1,
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  created.push(sf1, sf2, final, bronze);
  await markCategorySeeded(categoryId);
  return { matchCount: 4, matches: created, system: 'semis_bronze_final' };
}

async function generatePool23(config: BracketConfig) {
  // Pool of 2 + Pool of 3, best of each go to final, second of pool 3 + something to bronze
  const { categoryId, competitionId, competitorIds } = config;
  const created: string[] = [];

  // Pool A: competitors 0, 1 (1 match)
  // Pool B: competitors 2, 3, 4 (3 matches round-robin)
  const poolAMatch = nanoid();
  await db.insert(matches).values({
    id: poolAMatch,
    competitionId,
    categoryId,
    bracketType: 'pool',
    poolGroup: 'A',
    poolRoundNumber: 1,
    bracketRound: 1,
    bracketPosition: 1,
    competitor1Id: competitorIds[0],
    competitor2Id: competitorIds[1],
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  created.push(poolAMatch);

  let pbRound = 1;
  for (let i = 2; i < 4; i++) {
    for (let j = i + 1; j < 5; j++) {
      const m = nanoid();
      await db.insert(matches).values({
        id: m,
        competitionId,
        categoryId,
        bracketType: 'pool',
        poolGroup: 'B',
        poolRoundNumber: pbRound++,
        bracketRound: pbRound,
        bracketPosition: 1,
        competitor1Id: competitorIds[i],
        competitor2Id: competitorIds[j],
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      created.push(m);
    }
  }

  await markCategorySeeded(categoryId);
  return { matchCount: created.length, matches: created, system: 'pool_2_3' };
}

async function generatePoolToElimination(config: BracketConfig) {
  // Phase 1: Pool round-robin
  // Phase 2: Top from each pool go to elimination
  return await generateRoundRobin(config); // simplified for now
}

async function processByes(matchMap: Map<string, string>) {
  for (const matchId of matchMap.values()) {
    const match = await db.select().from(matches).where(eq(matches.id, matchId)).get();
    if (match && match.status === 'bye') {
      const winnerId = match.competitor1Id || match.competitor2Id;
      if (winnerId) {
        await db.update(matches).set({
          winnerId,
          winMethod: 'bye',
          status: 'finished',
          updatedAt: new Date().toISOString(),
        }).where(eq(matches.id, matchId));

        await advanceWinner(matchId, winnerId);
      }
    }
  }
}

async function markCategorySeeded(categoryId: string) {
  await db.update(categories).set({ status: 'seeded', updatedAt: new Date().toISOString() })
    .where(eq(categories.id, categoryId));
}

export async function advanceWinner(matchId: string, winnerId: string) {
  const match = await db.select().from(matches).where(eq(matches.id, matchId)).get();
  if (!match || !match.winnerToMatchId) return;

  const update: any = { updatedAt: new Date().toISOString() };
  if (match.winnerToSlot === 1) update.competitor1Id = winnerId;
  else update.competitor2Id = winnerId;

  await db.update(matches).set(update).where(eq(matches.id, match.winnerToMatchId));
}

export async function advanceLoser(matchId: string, loserId: string) {
  const match = await db.select().from(matches).where(eq(matches.id, matchId)).get();
  if (!match || !match.loserToMatchId) return;

  const update: any = { updatedAt: new Date().toISOString() };
  if (match.loserToSlot === 1) update.competitor1Id = loserId;
  else update.competitor2Id = loserId;

  await db.update(matches).set(update).where(eq(matches.id, match.loserToMatchId));
}
