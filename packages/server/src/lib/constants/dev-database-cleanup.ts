export const DEV_DATABASE_CLEANUP_ORG_COLUMN = "org_id";

export const DEV_DATABASE_CLEANUP_USER_COLUMN = "user_id";

export const DEV_DATABASE_CLEANUP_TABLES_WHERE_MISSING_ORG_MEANS_A_DELETED_ORG = ["scan_stats"] as const;

export const DEV_DATABASE_CLEANUP_EXTRA_USER_OWNED_COLUMNS = [
  { table: "impersonation_audit", column: "admin_user_id" },
] as const;

export const DEV_DATABASE_CLEANUP_GUEST_USER_COLUMNS = [
  { table: "trade_offers", column: "guest_user_id" },
  { table: "card_reservations", column: "guest_user_id" },
] as const;
