CREATE OR REPLACE FUNCTION clear_rule_price_date_when_rule_collection_changes() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM org_settings s
    CROSS JOIN LATERAL jsonb_path_query(
      s.sell_config, '$.rules[*] ? (@.isEnabled == true).match.collectionGuids[*]'
    ) AS named(collection_guid)
    JOIN collections c ON c.guid::text = lower(named.collection_guid #>> '{}')
    WHERE s.org_id = NEW.org_id AND c.id IN (OLD.collection_id, NEW.collection_id)
  ) THEN
    NEW.rule_priced_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER collection_cards_clear_rule_price_date_on_move BEFORE UPDATE OF collection_id
  ON "collection_cards"
  FOR EACH ROW
  WHEN (
    OLD.rule_priced_at IS NOT NULL
    AND NEW.rule_priced_at IS NOT DISTINCT FROM OLD.rule_priced_at
    AND NEW.collection_id IS DISTINCT FROM OLD.collection_id
  )
  EXECUTE FUNCTION clear_rule_price_date_when_rule_collection_changes();
