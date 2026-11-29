ALTER TABLE "collection_cards" ADD COLUMN "marketplace_listings" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
UPDATE "collection_cards" SET "marketplace_listings" = jsonb_build_object('tcgplayer', to_char("tcgplayer_listed_at", 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) WHERE "tcgplayer_listed_at" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "collection_cards" DROP COLUMN "tcgplayer_listed_at";--> statement-breakpoint
GRANT UPDATE ("marketplace_listings") ON "collection_cards" TO api_service;
