ALTER TABLE "platform_share_link_settings" ADD COLUMN "share_short_domain" text;--> statement-breakpoint
ALTER TABLE "platform_share_link_settings" ADD COLUMN "catalog_short_domain" text;--> statement-breakpoint
ALTER TABLE "platform_share_link_settings" ADD COLUMN "trade_short_domain" text;--> statement-breakpoint
ALTER TABLE "share_links" ADD COLUMN "short_domain" text;--> statement-breakpoint
ALTER TABLE "shop_catalogs" ADD COLUMN "short_domain" text;