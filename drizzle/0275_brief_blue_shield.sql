CREATE TABLE "marketplace_stock_removals" (
	"id" serial PRIMARY KEY NOT NULL,
	"guid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"marketplace" text NOT NULL,
	"collection_card_guid" uuid,
	"game_key" text NOT NULL,
	"collection_lang" text NOT NULL,
	"card" jsonb NOT NULL,
	"condition" text NOT NULL,
	"is_foil" boolean NOT NULL,
	"foil_type" text,
	"language" text,
	"reason" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "marketplace_stock_removals_guid_idx" UNIQUE("guid")
);
--> statement-breakpoint
ALTER TABLE "marketplace_stock_removals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "org_marketplaces" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" text NOT NULL,
	"marketplace" text NOT NULL,
	"stock_sync_enabled_at" timestamp,
	"activities" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "org_marketplaces" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "marketplace_stock_removals_org_marketplace_idx" ON "marketplace_stock_removals" USING btree ("org_id","marketplace","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "org_marketplaces_org_marketplace_idx" ON "org_marketplaces" USING btree ("org_id","marketplace");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "marketplace_stock_removals" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("marketplace_stock_removals"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "marketplace_stock_removals" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("marketplace_stock_removals"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "marketplace_stock_removals" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("marketplace_stock_removals"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("marketplace_stock_removals"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "marketplace_stock_removals" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("marketplace_stock_removals"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "api-service-policy-select" ON "marketplace_stock_removals" AS PERMISSIVE FOR SELECT TO "api_service" USING ("marketplace_stock_removals"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
CREATE POLICY "api-service-policy-update" ON "marketplace_stock_removals" AS PERMISSIVE FOR UPDATE TO "api_service" USING ("marketplace_stock_removals"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) WITH CHECK ("marketplace_stock_removals"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
CREATE POLICY "api-service-policy-delete" ON "marketplace_stock_removals" AS PERMISSIVE FOR DELETE TO "api_service" USING ("marketplace_stock_removals"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "org_marketplaces" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "org_marketplaces" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "org_marketplaces" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "org_marketplaces" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "api-service-policy-select" ON "org_marketplaces" AS PERMISSIVE FOR SELECT TO "api_service" USING ("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
CREATE POLICY "api-service-policy-update" ON "org_marketplaces" AS PERMISSIVE FOR UPDATE TO "api_service" USING ("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) WITH CHECK ("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
CREATE POLICY "api-service-policy-delete" ON "org_marketplaces" AS PERMISSIVE FOR DELETE TO "api_service" USING ("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
CREATE POLICY "api-service-policy-insert" ON "org_marketplaces" AS PERMISSIVE FOR INSERT TO "api_service" WITH CHECK ("org_marketplaces"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
GRANT SELECT, DELETE ON "marketplace_stock_removals" TO api_service;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "org_marketplaces" TO api_service;--> statement-breakpoint
GRANT USAGE, SELECT ON SEQUENCE "org_marketplaces_id_seq" TO api_service;--> statement-breakpoint
CREATE OR REPLACE FUNCTION queue_marketplace_stock_removals() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  INSERT INTO marketplace_stock_removals (
    org_id, marketplace, collection_card_guid, game_key, collection_lang,
    card, condition, is_foil, foil_type, language, reason
  )
  SELECT o.org_id, om.marketplace, o.guid, g.key, c.lang,
    o.card, o.condition, o.is_foil, o.foil_type, o.language, 'removed'
  FROM old_rows o
  JOIN org_marketplaces om
    ON om.org_id = o.org_id
    AND om.stock_sync_enabled_at IS NOT NULL
    AND jsonb_exists(o.marketplace_listings, om.marketplace)
  JOIN collections c ON c.id = o.collection_id
  JOIN games g ON g.id = c.game_id
  WHERE o.marketplace_listings <> '{}'::jsonb;
  RETURN NULL;
END;
$$;--> statement-breakpoint
CREATE TRIGGER collection_cards_queue_marketplace_stock_removals AFTER DELETE ON "collection_cards"
REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION queue_marketplace_stock_removals();
