ALTER TABLE "collections" ADD COLUMN "is_private" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "storage_locations" ADD COLUMN "is_private" boolean DEFAULT false NOT NULL;