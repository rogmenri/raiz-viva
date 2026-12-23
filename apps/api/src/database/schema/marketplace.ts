import { index, integer, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { listingStatusEnum, orderStatusEnum, paymentStatusEnum, shipmentStatusEnum } from './enums';
import { raizviva } from './pg-schema';
import { trees } from './trees';
import { addresses, users } from './users';

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** Publicación de venta de un árbol de la colección. Montos en centavos. */
export const listings = raizviva.table(
  'listings',
  {
    id: uuid().primaryKey().defaultRandom(),
    treeId: uuid()
      .notNull()
      .references(() => trees.id),
    sellerId: uuid()
      .notNull()
      .references(() => users.id),
    title: text().notNull(),
    description: text().notNull(),
    priceCents: integer().notNull(),
    currency: text().notNull().default('MXN'),
    status: listingStatusEnum().notNull().default('DRAFT'),
    ...timestamps,
  },
  (t) => [index().on(t.status)],
);

export const orders = raizviva.table(
  'orders',
  {
    id: uuid().primaryKey().defaultRandom(),
    listingId: uuid()
      .notNull()
      .references(() => listings.id),
    buyerId: uuid()
      .notNull()
      .references(() => users.id),
    sellerId: uuid()
      .notNull()
      .references(() => users.id),
    shippingAddressId: uuid()
      .notNull()
      .references(() => addresses.id),
    itemCents: integer().notNull(),
    shippingCents: integer().notNull().default(0),
    totalCents: integer().notNull(),
    currency: text().notNull().default('MXN'),
    status: orderStatusEnum().notNull().default('PENDING_PAYMENT'),
    ...timestamps,
  },
  (t) => [index().on(t.buyerId), index().on(t.sellerId)],
);

export const payments = raizviva.table('payments', {
  id: uuid().primaryKey().defaultRandom(),
  orderId: uuid()
    .notNull()
    .unique()
    .references(() => orders.id),
  provider: text().notNull(),
  providerRef: text(),
  checkoutUrl: text(),
  amountCents: integer().notNull(),
  status: paymentStatusEnum().notNull().default('PENDING'),
  ...timestamps,
});

export const shipments = raizviva.table('shipments', {
  id: uuid().primaryKey().defaultRandom(),
  orderId: uuid()
    .notNull()
    .unique()
    .references(() => orders.id),
  provider: text().notNull(),
  carrier: text(),
  trackingNumber: text(),
  labelUrl: text(),
  status: shipmentStatusEnum().notNull().default('PENDING'),
  ...timestamps,
});

export type Listing = typeof listings.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Shipment = typeof shipments.$inferSelect;
