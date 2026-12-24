CREATE TABLE "price_sync_follow_ups" (
	"org_id" text PRIMARY KEY NOT NULL,
	"prices_synced_at" timestamp NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp,
	"completed_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "price_sync_follow_ups" ENABLE ROW LEVEL SECURITY;