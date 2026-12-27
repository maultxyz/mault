export const REMOVED_CARD_COLUMNS_NOT_KEPT = [
  "captured_image_data_url",
  "captured_image_key",
  "captured_back_image_data_url",
  "captured_back_image_key",
  "alternative_matches",
  "diagnostics",
  "route_reason",
] as const;

export const REMOVED_CARD_COLUMNS_SET_ON_RESTORE = [
  "location_id",
  "location_position",
  "bin_emptied_at",
  "scanned_by_device_id",
  "intake_lot_id",
  "marketplace_listings",
  "marketplace_sent_prices",
  "tcgplayer_sent_price",
  "tcgplayer_price_sent_at",
  "ready_to_list_at",
  "updated_at",
] as const;
