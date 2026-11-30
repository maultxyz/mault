CREATE TABLE "audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"guid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"action" text NOT NULL,
	"actor_kind" text NOT NULL,
	"actor_user_id" text,
	"impersonated_by_user_id" text,
	"api_key_guid" text,
	"before" jsonb,
	"after" jsonb,
	"summary" text,
	"details" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "audit_log_guid_idx" UNIQUE("guid")
);
--> statement-breakpoint
ALTER TABLE "audit_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" USING btree ("org_id","entity_type","entity_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_log_org_action_idx" ON "audit_log" USING btree ("org_id","action","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_log_org_created_idx" ON "audit_log" USING btree ("org_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "card_reservations_collection_card_idx" ON "card_reservations" USING btree ("collection_card_id");--> statement-breakpoint
CREATE POLICY "api-service-policy-insert" ON "audit_log" AS PERMISSIVE FOR INSERT TO "api_service" WITH CHECK ("audit_log"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-select" ON "audit_log" AS PERMISSIVE FOR SELECT TO "authenticated" USING (("audit_log"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-insert" ON "audit_log" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (("audit_log"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-update" ON "audit_log" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (("audit_log"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))) WITH CHECK (("audit_log"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
CREATE POLICY "crud-authenticated-policy-delete" ON "audit_log" AS PERMISSIVE FOR DELETE TO "authenticated" USING (("audit_log"."org_id" = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id')));--> statement-breakpoint
GRANT INSERT ON "audit_log" TO api_service;--> statement-breakpoint
GRANT USAGE, SELECT ON SEQUENCE "audit_log_id_seq" TO api_service;--> statement-breakpoint
INSERT INTO "audit_log" ("guid", "org_id", "entity_type", "entity_id", "action", "actor_kind", "after", "created_at")
SELECT coalesce("guid", gen_random_uuid()), "org_id", 'binSet', "bin_set_guid", 'binSet.saved', 'unknown', "snapshot", "created_at"
FROM "bin_set_audit";--> statement-breakpoint
INSERT INTO "audit_log" ("guid", "org_id", "entity_type", "entity_id", "action", "actor_kind", "after", "created_at")
SELECT coalesce("guid", gen_random_uuid()), "org_id", 'binRoute', "device_id"::text, 'binRoute.updated', 'unknown',
  jsonb_build_object('binNumber', "bin_number", 'module', "module", 'direction', "direction"), "created_at"
FROM "bin_route_audit";--> statement-breakpoint
INSERT INTO "audit_log" ("guid", "org_id", "entity_type", "entity_id", "action", "actor_kind", "after", "created_at")
SELECT coalesce("guid", gen_random_uuid()), "org_id", 'binHeight', "device_id"::text, 'binHeight.updated', 'unknown',
  jsonb_build_object('binNumber', "bin_number", 'height', "height"), "created_at"
FROM "bin_height_audit";--> statement-breakpoint
INSERT INTO "audit_log" ("guid", "org_id", "entity_type", "entity_id", "action", "actor_kind", "after", "created_at")
SELECT coalesce("guid", gen_random_uuid()), "org_id", 'moduleConfig', "device_id"::text, 'moduleConfig.updated', 'unknown',
  jsonb_build_object(
    'moduleNumber', "module_number",
    'calibration', jsonb_build_object(
      'bottomClosed', "bottom_closed",
      'bottomOpen', "bottom_open",
      'paddleClosed', "paddle_closed",
      'paddleOpen', "paddle_open",
      'pusherLeft', "pusher_left",
      'pusherNeutral', "pusher_neutral",
      'pusherRight', "pusher_right",
      'pusherHoldDuration', "pusher_hold_duration",
      'paddleCloseDelay', "paddle_close_delay",
      'paddleOpenDelay', "paddle_open_delay"
    )
  ),
  "created_at"
FROM "module_config_audit";--> statement-breakpoint
INSERT INTO "audit_log" ("guid", "org_id", "entity_type", "entity_id", "action", "actor_kind", "after", "created_at")
SELECT coalesce("guid", gen_random_uuid()), "org_id", 'feederConfig', "device_id"::text, 'feederConfig.updated', 'unknown',
  jsonb_build_object(
    'speed', "speed",
    'duration', "duration",
    'pulseDuration', "pulse_duration",
    'pauseDuration', "pause_duration",
    'settleDuration', "settle_duration",
    'reverseSpeed', "reverse_speed",
    'reverseDuration', "reverse_duration",
    'feedRetryCount', "feed_retry_count"
  ),
  "created_at"
FROM "feeder_config_audit";--> statement-breakpoint
INSERT INTO "audit_log" ("guid", "org_id", "entity_type", "entity_id", "action", "actor_kind", "actor_user_id", "summary", "details", "created_at")
SELECT coalesce("guid", gen_random_uuid()), "org_id", 'organization', "org_id", "action",
  CASE WHEN "user_id" IS NULL THEN 'automatic' ELSE 'user' END, "user_id", "summary", "details", "created_at"
FROM "org_activity_log";--> statement-breakpoint
INSERT INTO "audit_log" ("org_id", "entity_type", "entity_id", "action", "actor_kind", "actor_user_id", "before", "after", "details", "created_at")
SELECT "org_id", 'collectionCard', coalesce("collection_card_id"::text, '0'), 'card.sellPriceChanged',
  CASE WHEN "user_id" IS NULL THEN 'automatic' ELSE 'user' END, "user_id",
  jsonb_build_object('price', "previous_price"),
  jsonb_build_object('price', "next_price"),
  jsonb_build_object(
    'scanGuid', "scan_guid",
    'cardName', "card_name",
    'setCode', "set_code",
    'collectorNumber', "collector_number",
    'isFoil', "is_foil",
    'condition', "condition",
    'currency', "currency",
    'source', "source",
    'ruleId', "rule_id",
    'ruleName', "rule_name"
  ),
  "created_at"
FROM "card_price_changes";
