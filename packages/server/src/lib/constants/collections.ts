import { sql } from "drizzle-orm";

export const NUMERIC_PREFIX_SQL_PATTERN = String.raw`^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)`;

export const CARD_FIELD_FILTER_ISO_DATE_SQL_PATTERN = String.raw`^\d{4}-\d{2}-\d{2}($|T)`;

export const CARD_FIELD_FILTER_DATE_SQL_PATTERN = String.raw`^\d{4}[-/]\d{2}[-/]\d{2}($|[T\s])`;

export const CARD_STATS_KEYS_CTE = "card_stats_keys";

export const CARD_STATS_PRICES_CTE = "card_stats_prices";

export const CARD_STATS_CATALOG_CTE = "card_stats_catalog";

export const CARD_FILTER_LANGUAGE_SQL = sql`COALESCE(cc.language, cc.card_lang, (SELECT language_collection.lang FROM collections language_collection WHERE language_collection.id = cc.collection_id))`;

export const JOINED_COLLECTION_CARD_LANGUAGE_SQL = sql`lower(COALESCE(cc.language, cc.card_lang, col.lang))`;

export const CARD_SEARCH_FIELDS = [
  "name",
  "setName",
  "set",
  "typeLine",
  "collectorNumber",
  "text",
];

export const COLLECTION_PREVIEW_SCAN_WINDOW = 50;

export const BUSINESS_CARD_TAGS_NEED_BUSINESS_TOOLS =
  "Listing tags need Buy and sell, which is not part of your plan.";
