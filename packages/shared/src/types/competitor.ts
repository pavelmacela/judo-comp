export interface Club {
  id: string;
  name: string;
  abbreviation: string | null;
  logoUrl: string | null;
  region: string | null;
  country: string;
  federationCode: string | null;
  headCoachName: string | null;
  contactEmail: string | null;
}

export interface Competitor {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  sex: 'M' | 'F';
  weightKg: number | null;
  beltRank: string | null;
  clubId: string | null;
  region: string | null;
  country: string;
  licenseNumber: string | null;
  licenseValidUntil: string | null;
}

export interface CompetitionRegistration {
  id: string;
  competitionId: string;
  categoryId: string;
  competitorId: string;
  seedNumber: number | null;
  weighInKg: number | null;
  weighInAt: string | null;
  registrationStatus: string;
}
