ALTER TABLE "org_settings" ALTER COLUMN "confirm_card_corrections" SET DEFAULT true;--> statement-breakpoint
UPDATE "org_settings" SET "confirm_card_corrections" = true;
