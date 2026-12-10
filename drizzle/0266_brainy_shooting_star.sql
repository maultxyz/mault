ALTER TABLE "org_profiles" ADD COLUMN "subdomain" text;--> statement-breakpoint
UPDATE "org_profiles" SET "subdomain" = "handle";--> statement-breakpoint
ALTER TABLE "org_profiles" ADD CONSTRAINT "org_profiles_subdomain_idx" UNIQUE("subdomain");