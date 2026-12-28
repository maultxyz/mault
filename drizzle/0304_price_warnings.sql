CREATE TABLE "card_price_watches" (
	"collection_card_id" integer PRIMARY KEY NOT NULL,
	"org_id" text NOT NULL,
	"priced_as" text NOT NULL,
	"currency" text NOT NULL,
	"reviewed_price" double precision,
	"current_price" double precision,
	"reviewed_sell_price" double precision,
	"current_sell_price" double precision,
	"warned_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "card_price_watches" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "card_price_watches" ADD CONSTRAINT "card_price_watches_collection_card_id_collection_cards_id_fk" FOREIGN KEY ("collection_card_id") REFERENCES "public"."collection_cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "card_price_watches_org_warned_idx" ON "card_price_watches" USING btree ("org_id","warned_at");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "card_price_watches" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("card_price_watches"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "card_price_watches" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("card_price_watches"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "card_price_watches" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("card_price_watches"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("card_price_watches"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "card_price_watches" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("card_price_watches"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE OR REPLACE FUNCTION clear_rule_price_date_when_pricing_inputs_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  NEW.rule_priced_at := NULL;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER collection_cards_clear_rule_price_date BEFORE UPDATE OF
  card_id, card, is_foil, foil_type, stamp, condition, language, acquisition_cost, acquisition_currency
  ON "collection_cards"
  FOR EACH ROW
  WHEN (
    OLD.rule_priced_at IS NOT NULL
    AND NEW.rule_priced_at IS NOT DISTINCT FROM OLD.rule_priced_at
    AND (
      NEW.card_id, NEW.card ->> 'lang', NEW.is_foil, NEW.foil_type, NEW.stamp, NEW.condition,
      NEW.language, NEW.acquisition_cost, NEW.acquisition_currency
    ) IS DISTINCT FROM (
      OLD.card_id, OLD.card ->> 'lang', OLD.is_foil, OLD.foil_type, OLD.stamp, OLD.condition,
      OLD.language, OLD.acquisition_cost, OLD.acquisition_currency
    )
  )
  EXECUTE FUNCTION clear_rule_price_date_when_pricing_inputs_change();
