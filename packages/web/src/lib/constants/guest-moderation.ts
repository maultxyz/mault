import type { GuestReportFormValues } from "@magic-vault/shared";

export const GUEST_REPORT_DEFAULT_VALUES: GuestReportFormValues = { reason: "spam", details: "" };

export const CONTENT_REPORTS_QUERY_KEY = "admin-content-reports";
export const BLOCKED_GUESTS_QUERY_KEY = "blocked-guests";
export const BLOCKED_GUESTS_SKELETON_ROWS = 2;
