ALTER TABLE "devices" ALTER COLUMN "pipelined_feed" SET DEFAULT true;--> statement-breakpoint
UPDATE "devices" SET "pipelined_feed" = true WHERE "pipelined_feed" = false;
