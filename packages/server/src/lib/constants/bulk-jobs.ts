export const BULK_JOB_CHUNK_SIZE = 1000;
export const BULK_JOB_FOIL_CHUNK_SIZE = 500;
export const BULK_JOB_STALLED_AFTER_MS = 60_000;
export const BULK_JOB_IN_PROGRESS_MESSAGE = "Cards are still being updated in the background. Try again when it's done.";
export const BULK_JOB_NOT_FOUND_MESSAGE = "This background update is no longer running.";
export const INTAKE_LOCKING_BULK_JOB_KINDS = ["intakeAccept", "intakeCancel"] as const;
