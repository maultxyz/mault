export interface BillingOverviewRow {
  plan: string | null;
  status: string | null;
  cancel_at_period_end: boolean | null;
  current_period_end_ms: number | null;
  stripe_price_id: string | null;
  scans_today: number;
  scans_this_month: number;
  collection_count: number;
  storage_location_count: number;
  sound_rule_count: number;
  led_rule_count: number;
  notification_rule_count: number;
}

export interface BillingOverview {
  billing: {
    plan: string;
    status: string | null;
    cancelAtPeriodEnd: boolean;
    currentPeriodEnd: Date | null;
    stripePriceId: string | null;
  } | null;
  scansToday: number;
  scansThisMonth: number;
  collectionCount: number;
  storageLocationCount: number;
  soundRuleCount: number;
  ledRuleCount: number;
  notificationRuleCount: number;
}
