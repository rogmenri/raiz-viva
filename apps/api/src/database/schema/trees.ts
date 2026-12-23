import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { pests, species } from './catalog';
import {
  careTaskStatusEnum,
  careTaskTypeEnum,
  diagnosisStatusEnum,
  healthStatusEnum,
  interventionTypeEnum,
  treeStageEnum,
} from './enums';
import { raizviva } from './pg-schema';
import { users } from './users';

export const trees = raizviva.table(
  'trees',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    speciesId: uuid()
      .notNull()
      .references(() => species.id),
    nickname: text().notNull(),
    stage: treeStageEnum().notNull().default('BONSAI'),
    style: text(), // moyogi, chokkan, cascada…
    estimatedAgeYears: integer(),
    pot: text(),
    substrate: text(),
    acquiredAt: date({ mode: 'date' }),
    healthStatus: healthStatusEnum().notNull().default('HEALTHY'),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index().on(t.ownerId)],
);

export const photos = raizviva.table(
  'photos',
  {
    id: uuid().primaryKey().defaultRandom(),
    treeId: uuid()
      .notNull()
      .references(() => trees.id, { onDelete: 'cascade' }),
    storageKey: text().notNull(),
    url: text().notNull(),
    takenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    notes: text(),
  },
  (t) => [index().on(t.treeId)],
);

export const careTasks = raizviva.table(
  'care_tasks',
  {
    id: uuid().primaryKey().defaultRandom(),
    treeId: uuid()
      .notNull()
      .references(() => trees.id, { onDelete: 'cascade' }),
    type: careTaskTypeEnum().notNull(),
    dueDate: date({ mode: 'string' }).notNull(),
    status: careTaskStatusEnum().notNull().default('PENDING'),
    completedAt: timestamp({ withTimezone: true }),
    notes: text(),
    autoCreated: boolean().notNull().default(true),
  },
  (t) => [index().on(t.treeId, t.dueDate)],
);

export const interventions = raizviva.table(
  'interventions',
  {
    id: uuid().primaryKey().defaultRandom(),
    treeId: uuid()
      .notNull()
      .references(() => trees.id, { onDelete: 'cascade' }),
    type: interventionTypeEnum().notNull(),
    performedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    title: text().notNull(),
    products: text(),
    notes: text(),
  },
  (t) => [index().on(t.treeId, t.performedAt)],
);

export type DiagnosisAlternative = { label: string; confidence: number };

export const diagnoses = raizviva.table(
  'diagnoses',
  {
    id: uuid().primaryKey().defaultRandom(),
    treeId: uuid()
      .notNull()
      .references(() => trees.id, { onDelete: 'cascade' }),
    photoId: uuid()
      .notNull()
      .references(() => photos.id, { onDelete: 'cascade' }),
    status: diagnosisStatusEnum().notNull().default('PENDING'),
    label: text(),
    confidence: doublePrecision(),
    alternatives: jsonb().$type<DiagnosisAlternative[]>(),
    pestId: uuid().references(() => pests.id),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.treeId)],
);

export type Tree = typeof trees.$inferSelect;
export type Photo = typeof photos.$inferSelect;
export type CareTask = typeof careTasks.$inferSelect;
export type Intervention = typeof interventions.$inferSelect;
export type Diagnosis = typeof diagnoses.$inferSelect;
