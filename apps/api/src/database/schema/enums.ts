import { pgEnum } from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['HOBBYIST', 'NURSERY', 'CLUB', 'ADMIN']);
export const planEnum = pgEnum('plan', ['FREE', 'PRO', 'BUSINESS']);
export const treeStageEnum = pgEnum('tree_stage', ['PREBONSAI', 'BONSAI']);

/** HEALTHY = Sano, ATTENTION = Atención, CHECK = Revisar */
export const healthStatusEnum = pgEnum('health_status', ['HEALTHY', 'ATTENTION', 'CHECK']);

export const careTaskTypeEnum = pgEnum('care_task_type', [
  'WATERING',
  'FERTILIZING',
  'PRUNING',
  'PINCHING',
  'WIRING',
  'WIRE_CHECK',
  'REPOTTING',
  'DEFOLIATION',
  'ROTATION',
  'TREATMENT',
]);
export const careTaskStatusEnum = pgEnum('care_task_status', ['PENDING', 'DONE', 'SKIPPED']);

export const interventionTypeEnum = pgEnum('intervention_type', [
  'WATERING',
  'FERTILIZING',
  'PRUNING',
  'WIRING',
  'REPOTTING',
  'DEFOLIATION',
  'TREATMENT',
  'DIAGNOSIS',
  'OTHER',
]);

export const diagnosisStatusEnum = pgEnum('diagnosis_status', ['PENDING', 'COMPLETED', 'FAILED']);

export const listingStatusEnum = pgEnum('listing_status', [
  'DRAFT',
  'ACTIVE',
  'RESERVED',
  'SOLD',
  'CANCELLED',
]);
export const orderStatusEnum = pgEnum('order_status', [
  'PENDING_PAYMENT',
  'PAID',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
]);
export const paymentStatusEnum = pgEnum('payment_status', [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'REFUNDED',
]);
export const shipmentStatusEnum = pgEnum('shipment_status', [
  'PENDING',
  'LABEL_CREATED',
  'IN_TRANSIT',
  'DELIVERED',
  'RETURNED',
]);

export type Role = (typeof roleEnum.enumValues)[number];
export type HealthStatus = (typeof healthStatusEnum.enumValues)[number];
export type CareTaskType = (typeof careTaskTypeEnum.enumValues)[number];
export type InterventionType = (typeof interventionTypeEnum.enumValues)[number];
export type ListingStatus = (typeof listingStatusEnum.enumValues)[number];
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
