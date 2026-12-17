import type { PiScanRemovalAction } from "@magic-vault/shared";

export const PI_CAMERA_FRAME_URL = "http://127.0.0.1:8765/frame";
export const PI_CAMERA_FRAME_TIMEOUT_MS = 15_000;

export const PI_SCAN_FEED_TIMEOUT_MS = 20_000;
export const PI_SCAN_ROUTE_TIMEOUT_MS = 45_000;
export const PI_SCAN_STATUS_TIMEOUT_MS = 3_000;
export const PI_SCAN_NEUTRAL_TIMEOUT_MS = 8_000;
export const PI_SCAN_PORT_DRAIN_MS = 150;

export const PI_SCAN_POLL_MS = 200;

export const PI_SCAN_PENDING_DIRECTORY = "pending-scans";
export const PI_SCAN_COMM_LOG_ENTRIES = 200;
export const PI_SCAN_PENDING_REJECTED_SUFFIX = ".rejected";
export const PI_SCAN_RECOVERY_MAX_ATTEMPTS = 3;
export const PI_SCAN_KEPT_REJECTION_STATUSES = [403];
export const PI_SCAN_EMERGENCY_STOP_MESSAGE =
  "Emergency stop. Remove any card left in the sorter, then start again to reset it.";
export const PI_SCAN_EMERGENCY_STOP_UNCONFIRMED_MESSAGE =
  "Scanning stopped, but the sorter did not confirm the emergency stop, so the current card may still be sorted. Update the sorter firmware.";
export const PI_SCAN_CARD_STUCK_IN_MODULE_ONE_MESSAGE =
  "A card is stuck in module 1. Remove it, then resume.";
export const PI_SCAN_SECOND_ATTEMPT_MESSAGES = {
  unidentified:
    "The card could not be identified. Straighten it in module 1 and try again, or sort it anyway.",
  ambiguous:
    "The match is unsure. Straighten the card in module 1 and try again, or sort it anyway.",
} as const;

export const PI_SCAN_SESSION_START_CODES = ["running", "busy", "missing", "unsupported", "invalid"] as const;

export const PI_SCAN_REMOVAL_ACTIONS: PiScanRemovalAction["action"][] = [
  "select",
  "drop",
  "clear",
  "remove",
];

export const PI_SCAN_PENDING_SAVE_EVENT = "pi_scan_pending_save";
export const PI_SCAN_BLURRY_FRAME_RETAKES = 2;
