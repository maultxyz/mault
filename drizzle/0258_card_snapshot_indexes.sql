CREATE INDEX "collection_cards_inventory_group_idx" ON "collection_cards" USING btree ("collection_id","card_id","card_lang","is_foil","foil_type","stamp","condition","card_saved_price","card_saved_price_foil","card_saved_price_eur","card_saved_price_eur_foil","card_saved_price_card_kingdom","card_saved_price_card_kingdom_foil","intake_lot_id","org_id","created_at","is_corrected","low_confidence_match","has_alternative_matches","acquisition_cost","acquisition_currency");--> statement-breakpoint
CREATE INDEX "collection_cards_needs_review_idx" ON "collection_cards" USING btree ("collection_id","scanned_at") WHERE "collection_cards"."is_reviewed" = false AND ("collection_cards"."low_confidence_match" OR "collection_cards"."has_alternative_matches") AND "collection_cards"."is_corrected" = false;--> statement-breakpoint
DROP INDEX "collection_cards_org_inventory_group_idx";--> statement-breakpoint
CREATE STATISTICS IF NOT EXISTS "collection_cards_collection_org_dependency" (dependencies) ON "collection_id", "org_id" FROM "collection_cards";--> statement-breakpoint
ANALYZE "collection_cards";--> statement-breakpoint
DELETE FROM "org_card_stats" WHERE "variant" LIKE 'stats-report:%';
