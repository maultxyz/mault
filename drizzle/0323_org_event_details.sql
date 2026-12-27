ALTER TABLE "org_events" ADD COLUMN "kind" text DEFAULT 'other' NOT NULL;--> statement-breakpoint
ALTER TABLE "org_events" ADD COLUMN "ends_on" date;--> statement-breakpoint
ALTER TABLE "org_events" ADD COLUMN "details" jsonb DEFAULT '{"game":"","format":"","entryFee":"","prizes":"","maxPlayers":null,"booth":"","activities":[]}'::jsonb NOT NULL;