CREATE TABLE "manapool_connections" (
	"org_id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"access_token" text NOT NULL,
	"access_token_expires_at" timestamp NOT NULL,
	"refresh_token" text NOT NULL,
	"tokens_refreshed_at" timestamp DEFAULT now() NOT NULL,
	"connected_by" text NOT NULL,
	"connected_at" timestamp DEFAULT now() NOT NULL,
	"last_uploaded_at" timestamp,
	"last_error_code" text,
	"uploaded_copy_count" integer DEFAULT 0 NOT NULL,
	"scopes" text DEFAULT '' NOT NULL,
	"order_webhook_key" text,
	"order_webhook_id" text,
	"order_webhook_secret" text,
	"last_order_imported_at" timestamp,
	"imported_order_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "manapool_connections_order_webhook_key_idx" UNIQUE("order_webhook_key")
);
--> statement-breakpoint
ALTER TABLE "manapool_connections" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "fulfilment_orders" ADD COLUMN "external_order_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "fulfilment_orders_external_order_idx" ON "fulfilment_orders" USING btree ("org_id","source","external_order_id") WHERE "fulfilment_orders"."external_order_id" IS NOT NULL;--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "manapool_connections" AS PERMISSIVE FOR SELECT TO "authenticated" USING (false);--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "manapool_connections" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (false);--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "manapool_connections" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (false) WITH CHECK (false);--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "manapool_connections" AS PERMISSIVE FOR DELETE TO "authenticated" USING (false);