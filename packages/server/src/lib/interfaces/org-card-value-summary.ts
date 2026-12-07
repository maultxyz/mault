import type { OrgPricing } from "@magic-vault/shared";
import type { WidgetCollectionCardPick } from "./widget-summary";

export interface OrgCardValueSummaryCollection {
  guid: string | null;
  name: string;
  cardCount: number;
  value: number | null;
}

export interface OrgCardValueSummaryRow {
  collection_values: OrgCardValueSummaryCollection[];
  top_card_scan_ids: string[];
  scan_days: OrgScanDay[];
  recent_card_scan_ids: string[];
}

export interface OrgScanDay {
  day: string;
  count: number;
}

export interface OrgCardSnapshotPricing {
  pricing: OrgPricing;
  day: string;
  is_value_pending?: boolean;
}

export interface OrgCardValueSummary extends OrgCardValueSummaryRow, OrgCardSnapshotPricing {}

export interface OrgWidgetPicksRow {
  collection_picks: WidgetCollectionCardPick[];
  org_biggest_price_rise_scan_id: string | null;
  org_biggest_price_drop_scan_id: string | null;
  org_daily_shuffle_scan_ids: string[];
  latest_price_update_day?: string | null;
  needs_review_count: number;
  review_scan_ids: string[];
}

export interface OrgWidgetPicks extends OrgWidgetPicksRow, OrgCardSnapshotPricing {}

export interface OrgHomeSnapshotRow extends OrgCardValueSummaryRow, OrgWidgetPicksRow {}

export interface OrgHomeSnapshot extends OrgHomeSnapshotRow, OrgCardSnapshotPricing {}
