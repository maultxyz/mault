export const SANDBOX_COPY_CHUNK_SIZE = 250;
export const SANDBOX_COPY_OBJECT_CONCURRENCY = 25;
export const SANDBOX_DELETE_CHUNK_SIZE = 1_000;

export const SANDBOX_ORGANIZATION_NAME_PREFIX = "Sandbox: ";

export const SANDBOX_CHECKOUT_REFUSED_MESSAGE = "Sandbox organizations can't buy a plan.";

export const ORG_TABLES_LEFT_OUT_OF_SANDBOXES: readonly string[] = [
  "api_key_usage_daily",
  "audit_log",
  "auto_reprice_alert_views",
  "bulk_job_notices",
  "bulk_jobs",
  "content_reports",
  "manapool_connections",
  "marketplace_stock_removals",
  "org_api_keys",
  "org_card_stats",
  "org_card_stats_dirty",
  "org_custom_domains",
  "org_marketplaces",
  "organization_membership_grants",
  "pi_host_setup_codes",
  "pi_hosts",
  "platform_foil_labels",
  "platform_match_validations",
  "price_sync_follow_ups",
  "sandbox_organizations",
  "scan_stats",
  "self_hosted_daily_scan_stats",
  "share_links",
  "stats_sync_connections",
  "stats_sync_keys",
  "webhook_endpoints",
  "webhook_events",
];

export const SANDBOX_DELETE_FROM_INSIDE_MESSAGE = "Switch to another organization before deleting this sandbox.";
