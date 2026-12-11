ALTER TABLE "org_settings" ADD COLUMN "subdomain" text;--> statement-breakpoint
ALTER TABLE "org_settings" ADD COLUMN "domain_shop_catalog_id" integer;--> statement-breakpoint
ALTER TABLE "org_settings" ADD CONSTRAINT "org_settings_subdomain_idx" UNIQUE("subdomain");--> statement-breakpoint
INSERT INTO "org_settings" ("org_id", "subdomain", "domain_shop_catalog_id")
SELECT "org_id", "subdomain", "domain_shop_catalog_id" FROM "org_profiles"
WHERE "subdomain" IS NOT NULL OR "domain_shop_catalog_id" IS NOT NULL
ON CONFLICT ("org_id") DO UPDATE SET "subdomain" = EXCLUDED."subdomain", "domain_shop_catalog_id" = EXCLUDED."domain_shop_catalog_id";
