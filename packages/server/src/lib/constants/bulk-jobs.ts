import type { BulkJobTotals } from "../interfaces/bulk-jobs";

export const BULK_JOB_CHUNK_SIZE = 1000;
export const BULK_JOB_FOIL_CHUNK_SIZE = 500;
export const BULK_JOB_MOVE_BY_RULES_CHUNK_SIZE = 500;
export const BULK_JOB_CSV_IMPORT_CHUNK_SIZE = 100;
export const BULK_JOB_CSV_IMPORT_MAX_COPIES_PER_ITEM = 10;
export const BULK_JOB_MAX_RUNNING_ORGS = 2;
export const NO_BULK_JOB_TOTALS: BulkJobTotals = { changedCount: 0, valueBefore: 0, valueAfter: 0 };
export const BULK_JOB_STALLED_AFTER_MS = 60_000;
export const BULK_JOB_IN_PROGRESS_MESSAGE = "Cards are still being updated in the background. Try again when it's done.";
export const BULK_JOB_NOT_FOUND_MESSAGE = "This background update is no longer running.";
export const INTAKE_LOCKING_BULK_JOB_KINDS = ["intakeAccept", "intakeCancel"] as const;
export const BULK_JOB_NOT_DISMISSIBLE_MESSAGE = "This background update can't be dismissed.";
