ALTER TABLE "led_rules" ADD COLUMN "sound_clip_id" integer;--> statement-breakpoint
ALTER TABLE "led_rules" ADD CONSTRAINT "led_rules_sound_clip_id_sound_clips_id_fk" FOREIGN KEY ("sound_clip_id") REFERENCES "public"."sound_clips"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
INSERT INTO "led_rules" ("guid", "name", "trigger", "event", "game_id", "rules", "steps", "sound_clip_id", "position", "is_enabled", "org_id", "is_deleted", "deleted_at", "created_at", "updated_at")
SELECT s."guid", s."name", 'card', NULL, s."game_id", s."rules", '[]'::jsonb, s."clip_id",
  COALESCE((SELECT max(l."position") FROM "led_rules" l WHERE l."org_id" = s."org_id"), -1)
    + row_number() OVER (PARTITION BY s."org_id" ORDER BY s."game_id", s."position", s."id"),
  s."is_enabled", s."org_id", s."is_deleted", s."deleted_at", s."created_at", s."updated_at"
FROM "sound_rules" s
WHERE NOT EXISTS (SELECT 1 FROM "led_rules" l WHERE l."guid" = s."guid");
