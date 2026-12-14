ALTER TABLE "trade_offers" ADD COLUMN "decline_alert_seen_at" timestamp;--> statement-breakpoint
UPDATE "trade_offers" SET "decline_alert_seen_at" = COALESCE("responded_at", now()) WHERE "status" = 'declined';
