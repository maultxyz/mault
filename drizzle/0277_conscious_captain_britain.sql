ALTER TABLE "card_sales" ADD COLUMN "sold_through" text;
--> statement-breakpoint
UPDATE "card_sales" SET "sold_through" = CASE WHEN "order_id" IS NULL THEN 'reservation' ELSE 'pick' END WHERE "sold_through" IS NULL;
