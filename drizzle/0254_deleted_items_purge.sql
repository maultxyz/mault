ALTER TABLE "accuracy_checks" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "bin_heights" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "bin_routes" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "bin_sets" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "bins" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "devices" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "fulfilment_orders" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "import_templates" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "intake_lots" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "led_rules" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "module_configs" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "notification_rules" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "preset_workflow_steps" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "preset_workflows" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "shop_catalogs" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "sound_clips" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "sound_rules" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "storage_locations" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "unmatched_cards" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
CREATE OR REPLACE FUNCTION stamp_soft_delete_time() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.is_deleted THEN
    NEW.deleted_at := now();
  ELSE
    NEW.deleted_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
UPDATE "bin_sets" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER bin_sets_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "bin_sets"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "preset_workflows" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER preset_workflows_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "preset_workflows"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "preset_workflow_steps" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER preset_workflow_steps_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "preset_workflow_steps"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "devices" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER devices_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "devices"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "bins" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER bins_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "bins"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "bin_routes" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER bin_routes_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "bin_routes"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "bin_heights" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER bin_heights_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "bin_heights"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "module_configs" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER module_configs_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "module_configs"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "collections" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER collections_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "collections"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "storage_locations" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER storage_locations_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "storage_locations"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "intake_lots" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER intake_lots_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "intake_lots"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "import_templates" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER import_templates_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "import_templates"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "shop_catalogs" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER shop_catalogs_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "shop_catalogs"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "fulfilment_orders" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER fulfilment_orders_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "fulfilment_orders"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "accuracy_checks" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER accuracy_checks_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "accuracy_checks"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "unmatched_cards" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER unmatched_cards_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "unmatched_cards"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "sound_clips" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER sound_clips_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "sound_clips"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "led_rules" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER led_rules_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "led_rules"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "sound_rules" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER sound_rules_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "sound_rules"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();--> statement-breakpoint
UPDATE "notification_rules" SET "deleted_at" = now() WHERE "is_deleted";--> statement-breakpoint
CREATE TRIGGER notification_rules_stamp_soft_delete_time
BEFORE UPDATE OF "is_deleted" ON "notification_rules"
FOR EACH ROW
WHEN (OLD.is_deleted IS DISTINCT FROM NEW.is_deleted)
EXECUTE FUNCTION stamp_soft_delete_time();
