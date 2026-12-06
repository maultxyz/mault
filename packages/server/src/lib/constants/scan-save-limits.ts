export const SCAN_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
export const SCAN_IMAGE_TEXT_MAX_LENGTH = 2048;
export const SCAN_IMAGE_CONTENT_TYPE_PATTERN = /^image\/(?:jpeg|png|webp)$/;
export const SCAN_DIAGNOSTICS_MAX_JSON_LENGTH = 256 * 1024;
export const UNMATCHED_SCANS_PER_ORG_DAILY_MAX = 10_000;
export const UNMATCHED_SCAN_DAILY_LIMIT_MESSAGE = `Up to ${UNMATCHED_SCANS_PER_ORG_DAILY_MAX} unmatched scans can be saved per day.`;
