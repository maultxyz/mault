ALTER TABLE "marketplace_stock_removals" ADD COLUMN "stamp" text;--> statement-breakpoint
CREATE OR REPLACE FUNCTION queue_marketplace_stock_removals() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  INSERT INTO marketplace_stock_removals (
    org_id, marketplace, collection_card_guid, game_key, collection_lang,
    card, condition, is_foil, foil_type, stamp, language, reason
  )
  SELECT o.org_id, om.marketplace, o.guid, g.key, c.lang,
    o.card, o.condition, o.is_foil, o.foil_type, o.stamp, o.language, 'removed'
  FROM old_rows o
  JOIN org_marketplaces om
    ON om.org_id = o.org_id
    AND om.stock_sync_enabled_at IS NOT NULL
    AND jsonb_exists(o.marketplace_listings, om.marketplace)
  JOIN collections c ON c.id = o.collection_id
  JOIN games g ON g.id = c.game_id
  WHERE o.marketplace_listings <> '{}'::jsonb;
  RETURN NULL;
END;
$$;
