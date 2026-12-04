DROP INDEX "collection_cards_org_updated_idx";--> statement-breakpoint
DROP INDEX "collection_cards_org_id_idx";--> statement-breakpoint
CREATE INDEX "collection_cards_org_updated_idx" ON "collection_cards" USING btree ("org_id","updated_at","id","collection_id");--> statement-breakpoint
CREATE INDEX "collection_cards_org_id_idx" ON "collection_cards" USING btree ("org_id","id","collection_id");