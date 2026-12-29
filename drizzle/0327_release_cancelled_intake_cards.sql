WITH "stuck_cards" AS (
  SELECT "cc"."id", "cc"."org_id", "cc"."intake_lot_id"
  FROM "collection_cards" "cc"
  JOIN "intake_lots" "il" ON "il"."id" = "cc"."intake_lot_id"
  WHERE "il"."status" = 'cancelled'
), "remembered_cards" AS (
  INSERT INTO "audit_log" ("org_id", "entity_type", "entity_id", "action", "actor_kind", "after")
  SELECT "org_id", 'intakeLot', "intake_lot_id"::text, 'removedCard.detached', 'automatic',
    jsonb_build_object('collectionCardIds', jsonb_agg("id" ORDER BY "id"))
  FROM "stuck_cards"
  GROUP BY "org_id", "intake_lot_id"
)
UPDATE "collection_cards" "cc"
SET "intake_lot_id" = NULL, "updated_at" = now()
FROM "stuck_cards"
WHERE "cc"."id" = "stuck_cards"."id";
