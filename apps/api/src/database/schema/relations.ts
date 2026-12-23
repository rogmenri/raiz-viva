import { relations } from 'drizzle-orm';
import { pests, species } from './catalog';
import { listings, orders, payments, shipments } from './marketplace';
import { careTasks, diagnoses, interventions, photos, trees } from './trees';
import { addresses, users } from './users';

export const usersRelations = relations(users, ({ many }) => ({
  trees: many(trees),
  addresses: many(addresses),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  user: one(users, { fields: [addresses.userId], references: [users.id] }),
}));

export const speciesRelations = relations(species, ({ many }) => ({
  trees: many(trees),
}));

export const treesRelations = relations(trees, ({ one, many }) => ({
  owner: one(users, { fields: [trees.ownerId], references: [users.id] }),
  species: one(species, { fields: [trees.speciesId], references: [species.id] }),
  photos: many(photos),
  careTasks: many(careTasks),
  interventions: many(interventions),
  diagnoses: many(diagnoses),
  listings: many(listings),
}));

export const photosRelations = relations(photos, ({ one }) => ({
  tree: one(trees, { fields: [photos.treeId], references: [trees.id] }),
}));

export const careTasksRelations = relations(careTasks, ({ one }) => ({
  tree: one(trees, { fields: [careTasks.treeId], references: [trees.id] }),
}));

export const interventionsRelations = relations(interventions, ({ one }) => ({
  tree: one(trees, { fields: [interventions.treeId], references: [trees.id] }),
}));

export const diagnosesRelations = relations(diagnoses, ({ one }) => ({
  tree: one(trees, { fields: [diagnoses.treeId], references: [trees.id] }),
  photo: one(photos, { fields: [diagnoses.photoId], references: [photos.id] }),
  pest: one(pests, { fields: [diagnoses.pestId], references: [pests.id] }),
}));

export const listingsRelations = relations(listings, ({ one, many }) => ({
  tree: one(trees, { fields: [listings.treeId], references: [trees.id] }),
  seller: one(users, { fields: [listings.sellerId], references: [users.id] }),
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  listing: one(listings, { fields: [orders.listingId], references: [listings.id] }),
  shippingAddress: one(addresses, {
    fields: [orders.shippingAddressId],
    references: [addresses.id],
  }),
  payment: one(payments, { fields: [orders.id], references: [payments.orderId] }),
  shipment: one(shipments, { fields: [orders.id], references: [shipments.orderId] }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));

export const shipmentsRelations = relations(shipments, ({ one }) => ({
  order: one(orders, { fields: [shipments.orderId], references: [orders.id] }),
}));
