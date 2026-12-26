import { DATA_SECTION_KEYS } from "@magic-vault/shared";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/config";

export const ADMIN_CONTENT_REPORTS_QUERY_KEY = ["admin", "content-reports"] as const;
export const ADMIN_APP_SETTINGS_QUERY_KEY = ["admin", "app-settings"] as const;
export const ADMIN_ORGANIZATIONS_QUERY_KEY = ["admin", "organizations"] as const;
export const ADMIN_ACTIVE_SCAN_SESSIONS_QUERY_KEY = ["admin", "active-scan-sessions"] as const;
export const ADMIN_ACTIVE_SCAN_SESSIONS_REFRESH_MS = 15_000;
export const ADMIN_ORGANIZATION_PATHNAME = "/admin/organization";
export const ADMIN_DELETED_PATHNAME = "/admin/deleted";
export const ADMIN_SCAN_SESSIONS_PATHNAME = "/admin/scan-sessions";
export const ADMIN_DATA_SECTION_KEYS = DATA_SECTION_KEYS.filter((key) => IS_HOSTED_INSTANCE || key !== "matchValidation");
