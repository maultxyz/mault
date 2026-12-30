CREATE TABLE IF NOT EXISTS "webhook_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" text NOT NULL,
	"event" jsonb NOT NULL,
	"attempt" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp DEFAULT now() NOT NULL,
	"locked_until" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "webhook_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "module_configs" ADD COLUMN IF NOT EXISTS "card_settle_delay" integer DEFAULT 300 NOT NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "webhook_events_next_attempt_idx" ON "webhook_events" USING btree ("next_attempt_at");--> statement-breakpoint
DROP POLICY IF EXISTS "crud-authenticated-policy-select" ON "webhook_events";--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "webhook_events" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("webhook_events"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
DROP POLICY IF EXISTS "crud-authenticated-policy-insert" ON "webhook_events";--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "webhook_events" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("webhook_events"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
DROP POLICY IF EXISTS "crud-authenticated-policy-update" ON "webhook_events";--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "webhook_events" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("webhook_events"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("webhook_events"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
DROP POLICY IF EXISTS "crud-authenticated-policy-delete" ON "webhook_events";--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "webhook_events" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("webhook_events"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));