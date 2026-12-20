CREATE TABLE "foil_glint_calibration_cards" (
	"id" serial PRIMARY KEY NOT NULL,
	"guid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"device_id" integer NOT NULL,
	"card_number" integer NOT NULL,
	"is_foil" boolean NOT NULL,
	"is_removed" boolean DEFAULT false NOT NULL,
	"thumbnail_url" text,
	"profiles_by_camera_exposure" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "foil_glint_calibration_cards" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "devices" ADD COLUMN "foil_lighting_settings" jsonb;--> statement-breakpoint
ALTER TABLE "org_settings" ADD COLUMN "foil_glint_check_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "foil_glint_calibration_cards" ADD CONSTRAINT "foil_glint_calibration_cards_device_id_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "public"."devices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "foil_glint_calibration_cards_guid_idx" ON "foil_glint_calibration_cards" USING btree ("guid");--> statement-breakpoint
CREATE INDEX "foil_glint_calibration_cards_device_idx" ON "foil_glint_calibration_cards" USING btree ("device_id");--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "foil_glint_calibration_cards" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("foil_glint_calibration_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "foil_glint_calibration_cards" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("foil_glint_calibration_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "foil_glint_calibration_cards" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("foil_glint_calibration_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("foil_glint_calibration_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "foil_glint_calibration_cards" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("foil_glint_calibration_cards"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));