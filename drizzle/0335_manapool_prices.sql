CREATE TABLE "manapool_prices" (
	"manapool_card_id" text PRIMARY KEY NOT NULL,
	"scryfall_id" text,
	"market" double precision,
	"market_foil" double precision,
	"url" text,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "card_price_history" ADD COLUMN "price_manapool_cents" integer;--> statement-breakpoint
ALTER TABLE "card_price_history" ADD COLUMN "price_manapool_foil_cents" integer;--> statement-breakpoint
ALTER TABLE "card_prices" ADD COLUMN "price_manapool" double precision;--> statement-breakpoint
ALTER TABLE "card_prices" ADD COLUMN "price_manapool_foil" double precision;--> statement-breakpoint
CREATE INDEX "manapool_prices_scryfall_idx" ON "manapool_prices" USING btree ("scryfall_id");