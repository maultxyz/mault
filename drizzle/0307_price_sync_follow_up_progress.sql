ALTER TABLE "price_sync_follow_ups" ADD COLUMN "server_url" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "price_sync_follow_ups" ADD COLUMN "failed_at" timestamp;--> statement-breakpoint
ALTER TABLE "price_sync_follow_ups" ADD COLUMN "repriced_at" timestamp;--> statement-breakpoint
ALTER TABLE "price_sync_follow_ups" ADD COLUMN "repriced_card_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "price_sync_follow_ups" ADD COLUMN "repriced_value_change" double precision DEFAULT 0 NOT NULL;