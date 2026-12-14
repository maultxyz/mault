ALTER TABLE "shop_catalogs" ADD COLUMN "accepts_trade_offers" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "trade_offers" ADD COLUMN "shop_catalog_id" integer;--> statement-breakpoint
CREATE INDEX "trade_offers_shop_catalog_idx" ON "trade_offers" USING btree ("shop_catalog_id");