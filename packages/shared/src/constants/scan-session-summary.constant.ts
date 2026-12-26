import type { ScanSaveState } from "../interfaces/scan-session-summary.interface";

export const SCAN_PANEL_ALTERNATIVE_LIMIT = 4;

export const MARKABLE_SCAN_SAVE_STATES: ScanSaveState[] = ["saving", "queued", "saved"];

export const SCAN_SAVE_STATES_WITHOUT_VALUE: readonly ScanSaveState[] = [
  "failed",
  "notSaved",
  "removed",
];
