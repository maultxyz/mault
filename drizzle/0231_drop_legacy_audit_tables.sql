DROP POLICY "crud-authenticated-policy-select" ON "bin_height_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-insert" ON "bin_height_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-update" ON "bin_height_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-delete" ON "bin_height_audit" CASCADE;--> statement-breakpoint
DROP TABLE "bin_height_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-select" ON "bin_route_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-insert" ON "bin_route_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-update" ON "bin_route_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-delete" ON "bin_route_audit" CASCADE;--> statement-breakpoint
DROP TABLE "bin_route_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-select" ON "bin_set_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-insert" ON "bin_set_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-update" ON "bin_set_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-delete" ON "bin_set_audit" CASCADE;--> statement-breakpoint
DROP TABLE "bin_set_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-select" ON "card_price_changes" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-insert" ON "card_price_changes" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-update" ON "card_price_changes" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-delete" ON "card_price_changes" CASCADE;--> statement-breakpoint
DROP TABLE "card_price_changes" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-select" ON "feeder_config_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-insert" ON "feeder_config_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-update" ON "feeder_config_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-delete" ON "feeder_config_audit" CASCADE;--> statement-breakpoint
DROP TABLE "feeder_config_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-select" ON "module_config_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-insert" ON "module_config_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-update" ON "module_config_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-delete" ON "module_config_audit" CASCADE;--> statement-breakpoint
DROP TABLE "module_config_audit" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-select" ON "org_activity_log" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-insert" ON "org_activity_log" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-update" ON "org_activity_log" CASCADE;--> statement-breakpoint
DROP POLICY "crud-authenticated-policy-delete" ON "org_activity_log" CASCADE;--> statement-breakpoint
DROP TABLE "org_activity_log" CASCADE;--> statement-breakpoint
DROP TRIGGER IF EXISTS "collection_cards_record_events" ON "collection_cards";--> statement-breakpoint
DROP FUNCTION IF EXISTS record_collection_card_events();--> statement-breakpoint
DROP TABLE IF EXISTS "collection_card_events" CASCADE;
