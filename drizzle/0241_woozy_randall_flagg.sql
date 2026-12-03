ALTER TABLE "intake_lots" ADD COLUMN "accept_plan" jsonb;--> statement-breakpoint
ALTER TABLE "intake_lots" ADD COLUMN "accept_processed_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "intake_lots" ADD COLUMN "accept_updated_at" timestamp;--> statement-breakpoint
ALTER TABLE "intake_lots" ADD COLUMN "accept_failed_at" timestamp;