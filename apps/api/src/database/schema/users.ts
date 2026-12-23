import { boolean, doublePrecision, index, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { planEnum, roleEnum } from './enums';
import { raizviva } from './pg-schema';

export const users = raizviva.table('users', {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(),
  passwordHash: text().notNull(),
  name: text().notNull(),
  role: roleEnum().notNull().default('HOBBYIST'),
  plan: planEnum().notNull().default('FREE'),
  city: text(),
  latitude: doublePrecision(),
  longitude: doublePrecision(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const addresses = raizviva.table(
  'addresses',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fullName: text().notNull(),
    street: text().notNull(),
    district: text(), // Colonia
    city: text().notNull(),
    state: text().notNull(),
    postalCode: text().notNull(),
    country: text().notNull().default('MX'),
    phone: text().notNull(),
    isDefault: boolean().notNull().default(false),
  },
  (t) => [index().on(t.userId)],
);

export type User = typeof users.$inferSelect;
export type Address = typeof addresses.$inferSelect;
