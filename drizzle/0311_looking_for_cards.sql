CREATE TABLE "looking_for_cards" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" text NOT NULL,
	"game_key" text NOT NULL,
	"lang" text NOT NULL,
	"card_id" text NOT NULL,
	"position" integer NOT NULL,
	"most_wanted_rank" smallint,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "looking_for_cards_org_card_idx" UNIQUE("org_id","game_key","lang","card_id")
);
--> statement-breakpoint
ALTER TABLE "looking_for_cards" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "looking_for_cards_org_added_idx" ON "looking_for_cards" USING btree ("org_id","created_at");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "looking_for_cards" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("looking_for_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "looking_for_cards" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("looking_for_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "looking_for_cards" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("looking_for_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("looking_for_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "looking_for_cards" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("looking_for_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
INSERT INTO "looking_for_cards" ("org_id", "game_key", "lang", "card_id", "position")
SELECT settings."org_id", entry."card" ->> 'gameKey', entry."card" ->> 'lang', entry."card" ->> 'cardId', (entry."place" - 1)::int
FROM "org_settings" settings
CROSS JOIN LATERAL jsonb_array_elements(
	CASE WHEN jsonb_typeof(settings."looking_for_cards") = 'array' THEN settings."looking_for_cards" ELSE '[]'::jsonb END
) WITH ORDINALITY AS entry("card", "place")
WHERE entry."card" ->> 'gameKey' IS NOT NULL
	AND entry."card" ->> 'lang' IS NOT NULL
	AND entry."card" ->> 'cardId' IS NOT NULL
ON CONFLICT DO NOTHING;
