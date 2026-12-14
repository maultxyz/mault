ALTER TABLE "trade_offers" ADD COLUMN "counter_wanted_cards" jsonb;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "counter_offered_cards" jsonb;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "counter_offered_cash_amount" double precision;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "counter_offered_cash_currency" text;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "counter_given_cash_amount" double precision;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "counter_given_cash_currency" text;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "counter_note" text;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "counter_removes_wanted_cards_when_picked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "counter_creates_pick" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "counter_pick_name" text;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "countered_at" timestamp;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "countered_by_user_id" text;