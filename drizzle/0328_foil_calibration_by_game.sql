ALTER TABLE "devices" ADD COLUMN "foil_lighting_settings_by_game_key" jsonb;--> statement-breakpoint
ALTER TABLE "foil_lighting_calibration_cards" ADD COLUMN "game_key" text;