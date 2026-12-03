CREATE TABLE "bulk_jobs" (
	"id" serial PRIMARY KEY NOT NULL,
	"guid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"kind" text NOT NULL,
	"subject_guid" uuid NOT NULL,
	"subject_name" text NOT NULL,
	"target_guid" uuid,
	"target_name" text,
	"plan" jsonb NOT NULL,
	"actor" jsonb NOT NULL,
	"processed_count" integer DEFAULT 0 NOT NULL,
	"total_count" integer NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"failed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bulk_jobs_guid_idx" UNIQUE("guid")
);
--> statement-breakpoint
ALTER TABLE "bulk_jobs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "bulk_jobs_org_idx" ON "bulk_jobs" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "bulk_jobs_subject_idx" ON "bulk_jobs" USING btree ("subject_guid");--> statement-breakpoint
ALTER TABLE "intake_lots" DROP COLUMN "accept_plan";--> statement-breakpoint
ALTER TABLE "intake_lots" DROP COLUMN "accept_processed_count";--> statement-breakpoint
ALTER TABLE "intake_lots" DROP COLUMN "accept_updated_at";--> statement-breakpoint
ALTER TABLE "intake_lots" DROP COLUMN "accept_failed_at";--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "bulk_jobs" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("bulk_jobs"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "bulk_jobs" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("bulk_jobs"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "bulk_jobs" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("bulk_jobs"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("bulk_jobs"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "bulk_jobs" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("bulk_jobs"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));