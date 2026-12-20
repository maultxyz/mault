ALTER TABLE "foil_glint_calibration_cards" RENAME TO "foil_lighting_calibration_cards";--> statement-breakpoint
ALTER TABLE "foil_lighting_calibration_cards" RENAME CONSTRAINT "foil_glint_calibration_cards_pkey" TO "foil_lighting_calibration_cards_pkey";--> statement-breakpoint
ALTER TABLE "foil_lighting_calibration_cards" RENAME CONSTRAINT "foil_glint_calibration_cards_device_id_devices_id_fk" TO "foil_lighting_calibration_cards_device_id_devices_id_fk";--> statement-breakpoint
ALTER SEQUENCE "foil_glint_calibration_cards_id_seq" RENAME TO "foil_lighting_calibration_cards_id_seq";--> statement-breakpoint
ALTER INDEX "foil_glint_calibration_cards_guid_idx" RENAME TO "foil_lighting_calibration_cards_guid_idx";--> statement-breakpoint
ALTER INDEX "foil_glint_calibration_cards_device_idx" RENAME TO "foil_lighting_calibration_cards_device_idx";--> statement-breakpoint
ALTER TABLE "org_settings" RENAME COLUMN "foil_glint_check_enabled" TO "foil_lighting_check_enabled";--> statement-breakpoint
DELETE FROM "foil_lighting_calibration_cards";--> statement-breakpoint
UPDATE "devices" SET "foil_lighting_settings" = NULL WHERE "foil_lighting_settings" IS NOT NULL;
