ALTER TABLE "card_sales" DROP CONSTRAINT "card_sales_order_id_fulfilment_orders_id_fk";
--> statement-breakpoint
ALTER TABLE "card_sales" ADD COLUMN "sales_channel" text;
--> statement-breakpoint
UPDATE "card_sales" AS "cs" SET "sales_channel" = "fo"."sales_channel" FROM "fulfilment_orders" AS "fo" WHERE "fo"."id" = "cs"."order_id" AND "fo"."org_id" = "cs"."org_id" AND "cs"."sales_channel" IS NULL;
--> statement-breakpoint
UPDATE "card_sales" SET "sales_channel" = 'inStore' WHERE "order_id" IS NULL AND "order_ref" IS NULL AND "sales_channel" IS NULL;
