CREATE TABLE "blocked_guests" (
	"id" serial PRIMARY KEY NOT NULL,
	"guid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"guest_key_hash" text NOT NULL,
	"guest_user_id" text,
	"guest_name" text NOT NULL,
	"created_by_user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "blocked_guests_guid_idx" UNIQUE("guid")
);
--> statement-breakpoint
ALTER TABLE "blocked_guests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"guid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"source" text NOT NULL,
	"source_guid" uuid NOT NULL,
	"reason" text NOT NULL,
	"details" text,
	"guest_name" text NOT NULL,
	"guest_contact" text NOT NULL,
	"guest_note" text,
	"guest_key_hash" text NOT NULL,
	"guest_user_id" text,
	"reported_by_user_id" text,
	"status" text DEFAULT 'open' NOT NULL,
	"resolved_at" timestamp,
	"resolved_by_user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "content_reports_guid_idx" UNIQUE("guid")
);
--> statement-breakpoint
ALTER TABLE "content_reports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE UNIQUE INDEX "blocked_guests_org_guest_key_idx" ON "blocked_guests" USING btree ("org_id","guest_key_hash");--> statement-breakpoint
CREATE INDEX "blocked_guests_org_guest_user_idx" ON "blocked_guests" USING btree ("org_id","guest_user_id") WHERE "blocked_guests"."guest_user_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "content_reports_status_created_idx" ON "content_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "content_reports_org_idx" ON "content_reports" USING btree ("org_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "blocked_guests" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("blocked_guests"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "blocked_guests" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("blocked_guests"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "blocked_guests" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("blocked_guests"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("blocked_guests"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "blocked_guests" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("blocked_guests"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));