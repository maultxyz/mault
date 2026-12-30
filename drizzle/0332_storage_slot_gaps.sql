CREATE OR REPLACE FUNCTION close_storage_location_slot_gaps() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  left_location_id integer;
  left_location_ids integer[];
BEGIN
  IF TG_OP = 'DELETE' THEN
    SELECT array_agg(DISTINCT location_id ORDER BY location_id) INTO left_location_ids
    FROM old_rows
    WHERE location_id IS NOT NULL;
  ELSE
    SELECT array_agg(DISTINCT o.location_id ORDER BY o.location_id) INTO left_location_ids
    FROM old_rows o
    JOIN new_rows n ON n.id = o.id
    WHERE o.location_id IS NOT NULL
      AND o.location_id IS DISTINCT FROM n.location_id;
  END IF;
  IF left_location_ids IS NULL THEN
    RETURN NULL;
  END IF;
  FOREACH left_location_id IN ARRAY left_location_ids LOOP
    PERFORM pg_advisory_xact_lock(hashtext('storage_location:' || left_location_id));
  END LOOP;
  UPDATE collection_cards cc
  SET location_position = renumbered.position
  FROM (
    SELECT batched.id,
      (batched.batch_index * batched.batch_size + row_number() OVER (
        PARTITION BY batched.location_id, batched.batch_index
        ORDER BY batched.location_position, batched.id
      ))::integer AS position
    FROM (
      SELECT c.id, c.location_id, c.location_position,
        CASE WHEN sl.batch_size > 0 THEN sl.batch_size ELSE 0 END AS batch_size,
        CASE WHEN sl.batch_size > 0 THEN (c.location_position - 1) / sl.batch_size ELSE 0 END AS batch_index
      FROM collection_cards c
      JOIN storage_locations sl ON sl.id = c.location_id
      WHERE c.location_id = ANY(left_location_ids)
        AND c.location_position IS NOT NULL
    ) batched
  ) renumbered
  WHERE cc.id = renumbered.id
    AND cc.location_position IS DISTINCT FROM renumbered.position;
  RETURN NULL;
END;
$$;--> statement-breakpoint
CREATE TRIGGER collection_cards_storage_slot_gaps_update AFTER UPDATE ON "collection_cards"
REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION close_storage_location_slot_gaps();--> statement-breakpoint
CREATE TRIGGER collection_cards_storage_slot_gaps_delete AFTER DELETE ON "collection_cards"
REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION close_storage_location_slot_gaps();
