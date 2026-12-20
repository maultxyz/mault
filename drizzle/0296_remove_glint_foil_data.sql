DELETE FROM "foil_glint_calibration_cards" AS "card"
WHERE EXISTS (
  SELECT 1
  FROM jsonb_array_elements("card"."profiles_by_camera_exposure") AS "entry"
  WHERE NOT (("entry" -> 'profile') ? 'colorShiftByLedPair')
);--> statement-breakpoint
UPDATE "foil_glint_calibration_cards"
SET "profiles_by_camera_exposure" = (
  SELECT jsonb_agg(
    jsonb_build_object(
      'cameraExposure', "entry" -> 'cameraExposure',
      'profile', jsonb_build_object('colorShiftByLedPair', "entry" -> 'profile' -> 'colorShiftByLedPair')
    )
    ORDER BY "position"
  )
  FROM jsonb_array_elements("profiles_by_camera_exposure") WITH ORDINALITY AS "entries"("entry", "position")
);--> statement-breakpoint
UPDATE "devices"
SET "foil_lighting_settings" = NULL
WHERE "foil_lighting_settings" IS NOT NULL
  AND NOT ("foil_lighting_settings" ? 'colorShiftThreshold');--> statement-breakpoint
UPDATE "devices"
SET "foil_lighting_settings" = "foil_lighting_settings" - 'glintShareThreshold' - 'glintMaxUnlitLevel' - 'clippedChannelLevel' - 'detectionMethod'
WHERE "foil_lighting_settings" IS NOT NULL;
