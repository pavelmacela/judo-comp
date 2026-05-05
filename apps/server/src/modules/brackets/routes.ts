import type { FastifyPluginAsync } from 'fastify';
import { db } from '../../db/client.js';
import { categories, competitionRegistrations, matches, bracketSlots } from '@judo-comp/db-schema';
import { eq } from 'drizzle-orm';
import { generateBracket } from './engine.js';
import type { CompetitionSystem } from '@judo-comp/shared';

export const bracketRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: { categoryId: string } }>('/generate', async (request, reply) => {
    const { categoryId } = request.body as { categoryId: string };

    const category = db.select().from(categories).where(eq(categories.id, categoryId)).get();
    if (!category) return reply.status(404).send({ error: 'Category not found' });

    if (category.status !== 'pending') {
      return reply.status(400).send({ error: 'Category already has brackets generated' });
    }

    const registrations = db.select().from(competitionRegistrations)
      .where(eq(competitionRegistrations.categoryId, categoryId))
      .all()
      .filter(r => r.registrationStatus !== 'withdrawn' && r.registrationStatus !== 'no_show');

    if (registrations.length < 2) {
      return reply.status(400).send({ error: 'Need at least 2 competitors' });
    }

    const competitorIds = registrations
      .sort((a, b) => (a.seedNumber || 999) - (b.seedNumber || 999))
      .map(r => r.competitorId);

    const result = generateBracket({
      categoryId,
      competitionId: category.competitionId,
      system: category.competitionSystem as CompetitionSystem,
      competitorIds,
    });

    return reply.status(201).send(result);
  });

  fastify.get<{ Querystring: { categoryId: string } }>('/matches', async (request) => {
    const { categoryId } = request.query;
    return db.select().from(matches).where(eq(matches.categoryId, categoryId)).all();
  });

  fastify.get<{ Querystring: { categoryId: string } }>('/slots', async (request) => {
    const { categoryId } = request.query;
    return db.select().from(bracketSlots).where(eq(bracketSlots.categoryId, categoryId)).all();
  });
};
