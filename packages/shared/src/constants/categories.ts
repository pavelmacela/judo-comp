import type { AgeGroup, Gender } from '../types/competition.js';

export interface WeightClass {
  ageGroup: AgeGroup;
  sex: Gender;
  label: string;
  minKg: number | null;
  maxKg: number | null;
}

export const SPANISH_WEIGHT_CLASSES: WeightClass[] = [
  // Infantil Masculino
  { ageGroup: 'infantil', sex: 'M', label: '-30kg', minKg: null, maxKg: 30 },
  { ageGroup: 'infantil', sex: 'M', label: '-34kg', minKg: 30, maxKg: 34 },
  { ageGroup: 'infantil', sex: 'M', label: '-38kg', minKg: 34, maxKg: 38 },
  { ageGroup: 'infantil', sex: 'M', label: '-42kg', minKg: 38, maxKg: 42 },
  { ageGroup: 'infantil', sex: 'M', label: '-46kg', minKg: 42, maxKg: 46 },
  { ageGroup: 'infantil', sex: 'M', label: '-50kg', minKg: 46, maxKg: 50 },
  { ageGroup: 'infantil', sex: 'M', label: '-55kg', minKg: 50, maxKg: 55 },
  { ageGroup: 'infantil', sex: 'M', label: '-60kg', minKg: 55, maxKg: 60 },
  { ageGroup: 'infantil', sex: 'M', label: '-66kg', minKg: 60, maxKg: 66 },
  { ageGroup: 'infantil', sex: 'M', label: '+66kg', minKg: 66, maxKg: null },
  // Infantil Femenino
  { ageGroup: 'infantil', sex: 'F', label: '-28kg', minKg: null, maxKg: 28 },
  { ageGroup: 'infantil', sex: 'F', label: '-32kg', minKg: 28, maxKg: 32 },
  { ageGroup: 'infantil', sex: 'F', label: '-36kg', minKg: 32, maxKg: 36 },
  { ageGroup: 'infantil', sex: 'F', label: '-40kg', minKg: 36, maxKg: 40 },
  { ageGroup: 'infantil', sex: 'F', label: '-44kg', minKg: 40, maxKg: 44 },
  { ageGroup: 'infantil', sex: 'F', label: '-48kg', minKg: 44, maxKg: 48 },
  { ageGroup: 'infantil', sex: 'F', label: '-52kg', minKg: 48, maxKg: 52 },
  { ageGroup: 'infantil', sex: 'F', label: '-57kg', minKg: 52, maxKg: 57 },
  { ageGroup: 'infantil', sex: 'F', label: '-63kg', minKg: 57, maxKg: 63 },
  { ageGroup: 'infantil', sex: 'F', label: '+63kg', minKg: 63, maxKg: null },
  // Cadete Masculino
  { ageGroup: 'cadete', sex: 'M', label: '-46kg', minKg: null, maxKg: 46 },
  { ageGroup: 'cadete', sex: 'M', label: '-50kg', minKg: 46, maxKg: 50 },
  { ageGroup: 'cadete', sex: 'M', label: '-55kg', minKg: 50, maxKg: 55 },
  { ageGroup: 'cadete', sex: 'M', label: '-60kg', minKg: 55, maxKg: 60 },
  { ageGroup: 'cadete', sex: 'M', label: '-66kg', minKg: 60, maxKg: 66 },
  { ageGroup: 'cadete', sex: 'M', label: '-73kg', minKg: 66, maxKg: 73 },
  { ageGroup: 'cadete', sex: 'M', label: '-81kg', minKg: 73, maxKg: 81 },
  { ageGroup: 'cadete', sex: 'M', label: '-90kg', minKg: 81, maxKg: 90 },
  { ageGroup: 'cadete', sex: 'M', label: '+90kg', minKg: 90, maxKg: null },
  // Cadete Femenino
  { ageGroup: 'cadete', sex: 'F', label: '-40kg', minKg: null, maxKg: 40 },
  { ageGroup: 'cadete', sex: 'F', label: '-44kg', minKg: 40, maxKg: 44 },
  { ageGroup: 'cadete', sex: 'F', label: '-48kg', minKg: 44, maxKg: 48 },
  { ageGroup: 'cadete', sex: 'F', label: '-52kg', minKg: 48, maxKg: 52 },
  { ageGroup: 'cadete', sex: 'F', label: '-57kg', minKg: 52, maxKg: 57 },
  { ageGroup: 'cadete', sex: 'F', label: '-63kg', minKg: 57, maxKg: 63 },
  { ageGroup: 'cadete', sex: 'F', label: '-70kg', minKg: 63, maxKg: 70 },
  { ageGroup: 'cadete', sex: 'F', label: '+70kg', minKg: 70, maxKg: null },
  // Senior Masculino (IJF)
  { ageGroup: 'senior', sex: 'M', label: '-60kg', minKg: null, maxKg: 60 },
  { ageGroup: 'senior', sex: 'M', label: '-66kg', minKg: 60, maxKg: 66 },
  { ageGroup: 'senior', sex: 'M', label: '-73kg', minKg: 66, maxKg: 73 },
  { ageGroup: 'senior', sex: 'M', label: '-81kg', minKg: 73, maxKg: 81 },
  { ageGroup: 'senior', sex: 'M', label: '-90kg', minKg: 81, maxKg: 90 },
  { ageGroup: 'senior', sex: 'M', label: '-100kg', minKg: 90, maxKg: 100 },
  { ageGroup: 'senior', sex: 'M', label: '+100kg', minKg: 100, maxKg: null },
  // Senior Femenino (IJF)
  { ageGroup: 'senior', sex: 'F', label: '-48kg', minKg: null, maxKg: 48 },
  { ageGroup: 'senior', sex: 'F', label: '-52kg', minKg: 48, maxKg: 52 },
  { ageGroup: 'senior', sex: 'F', label: '-57kg', minKg: 52, maxKg: 57 },
  { ageGroup: 'senior', sex: 'F', label: '-63kg', minKg: 57, maxKg: 63 },
  { ageGroup: 'senior', sex: 'F', label: '-70kg', minKg: 63, maxKg: 70 },
  { ageGroup: 'senior', sex: 'F', label: '-78kg', minKg: 70, maxKg: 78 },
  { ageGroup: 'senior', sex: 'F', label: '+78kg', minKg: 78, maxKg: null },
];

export const AGE_GROUP_LABELS: Record<string, string> = {
  pre_infantil: 'Pre-Infantil',
  infantil: 'Infantil',
  cadete: 'Cadete',
  junior: 'Junior',
  senior: 'Senior',
  veterano: 'Veterano',
};

export const SPANISH_REGIONS = [
  'Andalucía',
  'Aragón',
  'Asturias',
  'Baleares',
  'Canarias',
  'Cantabria',
  'Castilla y León',
  'Castilla-La Mancha',
  'Cataluña',
  'Comunidad Valenciana',
  'Extremadura',
  'Galicia',
  'La Rioja',
  'Madrid',
  'Murcia',
  'Navarra',
  'País Vasco',
  'Ceuta',
  'Melilla',
] as const;
