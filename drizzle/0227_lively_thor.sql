ALTER TABLE "collection_cards" ADD COLUMN "tcgplayer_sent_price" double precision;--> statement-breakpoint
ALTER TABLE "collection_cards" ADD COLUMN "tcgplayer_price_sent_at" timestamp;--> statement-breakpoint
GRANT UPDATE ("tcgplayer_sent_price", "tcgplayer_price_sent_at") ON "collection_cards" TO api_service;
