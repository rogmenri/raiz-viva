import { raizviva } from './pg-schema';

export const roleEnum = raizviva.enum('role', ['HOBBYIST', 'NURSERY', 'CLUB', 'ADMIN']);
export const planEnum = raizviva.enum('plan', ['FREE', 'PRO', 'BUSINESS']);
export const treeStageEnum = raizviva.enum('tree_stage', ['PREBONSAI', 'BONSAI']);

/** HEALTHY = Sano, ATTENTION = Atención, CHECK = Revisar */
export const healthStatusEnum = raizviva.enum('health_status', ['HEALTHY', 'ATTENTION', 'CHECK']);

export const careTaskTypeEnum = raizviva.enum('care_task_type', [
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
export const careTaskStatusEnum = raizviva.enum('care_task_status', ['PENDING', 'DONE', 'SKIPPED']);

export const interventionTypeEnum = raizviva.enum('intervention_type', [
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

export const diagnosisStatusEnum = raizviva.enum('diagnosis_status', ['PENDING', 'COMPLETED', 'FAILED']);

export const listingStatusEnum = raizviva.enum('listing_status', [
  'DRAFT',
  'ACTIVE',
  'RESERVED',
  'SOLD',
  'CANCELLED',
]);
export const orderStatusEnum = raizviva.enum('order_status', [
  'PENDING_PAYMENT',
  'PAID',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
]);
export const paymentStatusEnum = raizviva.enum('payment_status', [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'REFUNDED',
]);
export const shipmentStatusEnum = raizviva.enum('shipment_status', [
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
