export const READ_ONLY_TRANSACTION_ERROR_CODE = "25006";
export const ROW_LEVEL_SECURITY_OFF_VALUE = "off";

export const ROLE_SWITCH_REFUSED_ERROR_CODES: ReadonlySet<string> = new Set(["42501", "42704", "22023"]);

export const DB_KEEPALIVE_INITIAL_DELAY_MS = 10_000;
export const DB_BACKGROUND_LOAD_QUERY_TIMEOUT_MS = 120_000;
export const DB_IDLE_TIMEOUT_MS = 90_000;
export const DB_TRANSACTION_STATEMENT_TIMEOUT_MS = 120_000;
export const DB_IDLE_IN_TRANSACTION_SESSION_TIMEOUT_MS = 60_000;
export const DB_SINGLE_STATEMENT_POOL_MAX = 6;
export const DB_APP_BOOTSTRAP_POOL_MAX = 10;
export const DB_BACKGROUND_WORK_POOL_MAX = 4;
export const DB_BACKGROUND_WORK_CONNECTION_TIMEOUT_MS = 120_000;
export const DB_PUBLIC_READ_STATEMENT_TIMEOUT_MS = 15_000;
export const DB_STORED_SNAPSHOT_POOL_MAX = 2;
export const DB_STORED_SNAPSHOT_CONNECTION_TIMEOUT_MS = 120_000;
export const STORED_SNAPSHOT_TRANSACTION_SETTINGS: Readonly<Record<string, string>> = { jit: "off" };
export const ORG_CARD_SNAPSHOT_TRANSACTION_SETTINGS: Readonly<Record<string, string>> = {
  enable_nestloop: "off",
  enable_bitmapscan: "off",
};
