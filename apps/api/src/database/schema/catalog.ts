import { jsonb, text, uuid } from 'drizzle-orm/pg-core';
import type { CareTaskType } from './enums';
import { raizviva } from './pg-schema';

/**
 * Reglas de cuidado por especie, usadas para generar el calendario.
 * Los intervalos están en días; `months` limita la tarea a ciertos meses (1-12).
 */
export type CareRules = Partial<
  Record<
    CareTaskType,
    {
      everyDays: number;
      /** Intervalo alternativo para los meses cálidos (abril-septiembre). */
      everyDaysHotSeason?: number;
      months?: number[];
    }
  >
>;

export const species = raizviva.table('species', {
  id: uuid().primaryKey().defaultRandom(),
  commonName: text().notNull(),
  scientificName: text().notNull().unique(),
  light: text().notNull(),
  watering: text().notNull(),
  substrate: text().notNull(),
  notes: text(),
  careRules: jsonb().$type<CareRules>().notNull().default({}),
});

export const pests = raizviva.table('pests', {
  id: uuid().primaryKey().defaultRandom(),
  /** Coincide con la etiqueta que devuelve el servicio de diagnóstico. */
  slug: text().notNull().unique(),
  name: text().notNull(),
  symptoms: text().notNull(),
  treatment: text().notNull(),
});

export type Species = typeof species.$inferSelect;
export type Pest = typeof pests.$inferSelect;
