CREATE TABLE "card_price_changes" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" text NOT NULL,
	"collection_card_id" integer,
	"scan_guid" uuid,
	"card_name" text DEFAULT '' NOT NULL,
	"set_code" text,
	"collector_number" text,
	"is_foil" boolean DEFAULT false NOT NULL,
	"condition" text,
	"previous_price" double precision,
	"next_price" double precision,
	"currency" text NOT NULL,
	"source" text NOT NULL,
	"rule_id" text,
	"rule_name" text,
	"user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "card_price_changes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "card_price_changes_org_created_idx" ON "card_price_changes" USING btree ("org_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "card_price_changes" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("card_price_changes"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "card_price_changes" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("card_price_changes"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "card_price_changes" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("card_price_changes"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("card_price_changes"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "card_price_changes" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("card_price_changes"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));