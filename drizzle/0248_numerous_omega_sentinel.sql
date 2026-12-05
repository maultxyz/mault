CREATE TABLE "platform_app_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"storage_locations_per_org" integer NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
