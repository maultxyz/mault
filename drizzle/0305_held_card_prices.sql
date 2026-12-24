CREATE TABLE "held_card_prices" (
	"collection_card_id" integer PRIMARY KEY NOT NULL,
	"org_id" text NOT NULL,
	"currency" text NOT NULL,
	"previous_price" double precision NOT NULL,
	"next_price" double precision NOT NULL,
	"rule_id" text NOT NULL,
	"rule_limit" text,
	"held_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "held_card_prices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "collection_cards" ADD COLUMN "rule_sell_limit" text;--> statement-breakpoint
ALTER TABLE "held_card_prices" ADD CONSTRAINT "held_card_prices_collection_card_id_collection_cards_id_fk" FOREIGN KEY ("collection_card_id") REFERENCES "public"."collection_cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "held_card_prices_org_idx" ON "held_card_prices" USING btree ("org_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "held_card_prices" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("held_card_prices"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "held_card_prices" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("held_card_prices"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "held_card_prices" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("held_card_prices"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("held_card_prices"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "held_card_prices" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("held_card_prices"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));