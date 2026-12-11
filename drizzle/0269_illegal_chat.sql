ALTER TABLE "collection_cards" ADD COLUMN "marketplace_sent_prices" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
UPDATE "collection_cards" SET "marketplace_sent_prices" = jsonb_build_object('tcgplayer', "tcgplayer_sent_price") WHERE "tcgplayer_sent_price" IS NOT NULL;--> statement-breakpoint
GRANT UPDATE ("marketplace_sent_prices") ON "collection_cards" TO api_service;
