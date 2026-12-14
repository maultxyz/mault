ALTER TABLE "trade_offers" ADD COLUMN "fulfilment_order_id" integer;--> statement-breakpoint
CREATE INDEX "trade_offers_fulfilment_order_idx" ON "trade_offers" USING btree ("fulfilment_order_id");