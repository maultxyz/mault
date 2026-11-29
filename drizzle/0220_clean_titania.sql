ALTER TABLE "collection_cards" ADD COLUMN "rule_sell_price" double precision;--> statement-breakpoint
ALTER TABLE "collection_cards" ADD COLUMN "rule_sell_currency" text;--> statement-breakpoint
ALTER TABLE "collection_cards" ADD COLUMN "rule_sell_rule_id" text;--> statement-breakpoint
ALTER TABLE "collection_cards" ADD COLUMN "rule_priced_at" timestamp;