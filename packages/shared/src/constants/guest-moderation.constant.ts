export const GUEST_MODERATION_SOURCES = ["tradeOffer", "cardReservationRequest"] as const;

export const GUEST_REPORT_REASONS = ["spam", "harassment", "offensive", "scam", "other"] as const;

export const GUEST_REPORT_DETAILS_MAX_LENGTH = 1000;

export const CONTENT_REPORT_STATUSES = ["open", "resolved"] as const;

export const CONTENT_REPORTS_PAGE_SIZE = 100;

export const BLOCKED_GUESTS_PATH = "/blocked-guests";
