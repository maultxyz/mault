export const BULK_JOB_KINDS = [
  "intakeAccept",
  "intakeTransfer",
  "intakeCancel",
  "collectionCards",
  "collectionToLocation",
  "cardsToLocation",
  "cardsFromLocation",
  "moveByRules",
  "csvImport",
  "reprice",
  "repriceUndo",
  "scanPhotoZip",
  "sandboxCopy",
  "sandboxDelete",
] as const;

export const BULK_COLLECTION_CARD_ACTIONS = [
  "condition",
  "foil",
  "tags",
  "move",
  "acceptReview",
  "remove",
] as const;

export const INTAKE_BULK_JOB_KINDS = ["intakeAccept", "intakeTransfer", "intakeCancel"] as const;

export const PRICING_BULK_JOB_KINDS = ["reprice", "repriceUndo"] as const;

export const BULK_JOB_STATUSES = ["stopped", "running", "waiting"] as const;

export const BULK_JOB_NOTICE_RETENTION_DAYS = 7;

export const BULK_JOB_NOTICES_MAX = 20;

export const BULK_JOB_PROGRESS_EVENT = "bulk_job_progress";

export const BULK_JOB_INLINE_MAX_CARDS = 500;
