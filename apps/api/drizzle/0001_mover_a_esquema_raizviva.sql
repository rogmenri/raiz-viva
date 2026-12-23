-- Mueve tablas y tipos de "public" a "raizviva" sin recrearlos: conserva datos, índices y llaves.
CREATE SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."care_task_status" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."care_task_type" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."diagnosis_status" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."health_status" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."intervention_type" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."listing_status" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."order_status" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."payment_status" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."plan" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."role" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."shipment_status" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TYPE "public"."tree_stage" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."addresses" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."users" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."pests" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."species" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."care_tasks" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."diagnoses" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."interventions" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."photos" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."trees" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."listings" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."orders" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."payments" SET SCHEMA "raizviva";--> statement-breakpoint
ALTER TABLE "public"."shipments" SET SCHEMA "raizviva";
