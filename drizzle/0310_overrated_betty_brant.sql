CREATE TABLE "bulk_job_notices" (
	"job_guid" uuid PRIMARY KEY NOT NULL,
	"org_id" text NOT NULL,
	"user_id" text NOT NULL,
	"job" jsonb NOT NULL,
	"finished_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bulk_job_notices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "bulk_jobs" ADD COLUMN "totals" jsonb;--> statement-breakpoint
ALTER TABLE "bulk_jobs" ADD COLUMN "server_url" text;--> statement-breakpoint
CREATE INDEX "bulk_job_notices_user_org_idx" ON "bulk_job_notices" USING btree ("user_id","org_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "bulk_job_notices" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("bulk_job_notices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "bulk_job_notices" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("bulk_job_notices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "bulk_job_notices" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("bulk_job_notices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub')) WITH CHECK ("bulk_job_notices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "bulk_job_notices" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("bulk_job_notices"."user_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'sub'));