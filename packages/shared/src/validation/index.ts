import { z } from 'zod';

export const competitionSchema = z.object({
  name: z.string().min(1).max(200),
  dateStart: z.string().date(),
  dateEnd: z.string().date().nullable().optional(),
  locationName: z.string().max(200).nullable().optional(),
  locationCity: z.string().max(100).nullable().optional(),
  locationCountry: z.string().max(3).default('ES'),
  competitionType: z.enum(['individual', 'team', 'mixed']).default('individual'),
  rulesVersion: z.string().default('IJF-2024'),
  matchDurationSeconds: z.number().int().min(60).max(600).default(240),
  goldenScoreEnabled: z.boolean().default(true),
  goldenScoreMaxSeconds: z.number().int().min(0).nullable().optional(),
  maxShidoBeforeHansoku: z.number().int().min(1).max(5).default(3),
  wazaariToIppon: z.number().int().min(1).max(3).default(2),
});

export const categorySchema = z.object({
  competitionId: z.string().min(1),
  name: z.string().min(1).max(100),
  ageGroup: z.enum(['pre_infantil', 'infantil', 'cadete', 'junior', 'senior', 'veterano']),
  sex: z.enum(['M', 'F', 'MIXED']),
  weightMinKg: z.number().positive().nullable().optional(),
  weightMaxKg: z.number().positive().nullable().optional(),
  competitionSystem: z.enum(['single_elimination', 'double_repechage', 'round_robin', 'pool_to_elimination']).default('double_repechage'),
  matchDurationSeconds: z.number().int().min(60).max(600).nullable().optional(),
  bronzeMatchEnabled: z.boolean().default(true),
  repechageEnabled: z.boolean().default(true),
});

export const competitorSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  dateOfBirth: z.string().date().nullable().optional(),
  sex: z.enum(['M', 'F']),
  weightKg: z.number().positive().max(300).nullable().optional(),
  beltRank: z.string().max(20).nullable().optional(),
  clubId: z.string().nullable().optional(),
  region: z.string().max(50).nullable().optional(),
  country: z.string().max(3).default('ES'),
  licenseNumber: z.string().max(50).nullable().optional(),
  licenseValidUntil: z.string().date().nullable().optional(),
});

export const clubSchema = z.object({
  name: z.string().min(1).max(200),
  abbreviation: z.string().max(10).nullable().optional(),
  region: z.string().max(50).nullable().optional(),
  country: z.string().max(3).default('ES'),
  federationCode: z.string().max(20).nullable().optional(),
  headCoachName: z.string().max(100).nullable().optional(),
  contactEmail: z.string().email().nullable().optional(),
});

export const registrationSchema = z.object({
  competitionId: z.string().min(1),
  categoryId: z.string().min(1),
  competitorId: z.string().min(1),
  seedNumber: z.number().int().positive().nullable().optional(),
});

export type CompetitionInput = z.infer<typeof competitionSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type CompetitorInput = z.infer<typeof competitorSchema>;
export type ClubInput = z.infer<typeof clubSchema>;
export type RegistrationInput = z.infer<typeof registrationSchema>;
