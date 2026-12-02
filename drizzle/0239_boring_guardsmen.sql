UPDATE "led_rules" SET "steps" = COALESCE((
  SELECT jsonb_agg(
    jsonb_set(step, '{leds}', COALESCE(
      NULLIF((SELECT jsonb_agg(led) FROM jsonb_array_elements(step -> 'leds') AS led WHERE (led)::int < 8), 'null'::jsonb),
      '[0,1,2,3,4,5,6,7]'::jsonb
    ))
    ORDER BY position
  )
  FROM jsonb_array_elements("steps") WITH ORDINALITY AS steps(step, position)
), '[]'::jsonb);--> statement-breakpoint
ALTER TABLE "led_rules" DROP COLUMN "color";--> statement-breakpoint
ALTER TABLE "led_rules" DROP COLUMN "effect";--> statement-breakpoint
ALTER TABLE "led_rules" DROP COLUMN "duration_ms";
