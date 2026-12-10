CREATE TABLE "org_custom_domains" (
	"id" serial PRIMARY KEY NOT NULL,
	"guid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"hostname" text NOT NULL,
	"provider_id" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"verification_records" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"checked_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "org_custom_domains_guid_idx" UNIQUE("guid"),
	CONSTRAINT "org_custom_domains_hostname_idx" UNIQUE("hostname")
);
--> statement-breakpoint
ALTER TABLE "org_custom_domains" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "org_custom_domains_org_idx" ON "org_custom_domains" USING btree ("org_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "org_custom_domains" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("org_custom_domains"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "org_custom_domains" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("org_custom_domains"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "org_custom_domains" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("org_custom_domains"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("org_custom_domains"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "org_custom_domains" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("org_custom_domains"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));