import type { GuestReportFormValues } from "@magic-vault/shared";

export const GUEST_REPORT_DEFAULT_VALUES: GuestReportFormValues = { reason: "spam", details: "" };

export const GUEST_MODERATION_ACTION_REPORT = "guest-report";

export const GUEST_MODERATION_ACTION_TOGGLE_BLOCK = "guest-toggle-block";
