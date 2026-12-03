export const BULK_JOB_KINDS = [
  "intakeAccept",
  "intakeTransfer",
  "intakeCancel",
  "collectionCards",
  "collectionToLocation",
  "cardsToLocation",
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

export const BULK_JOB_PROGRESS_EVENT = "bulk_job_progress";

export const BULK_JOB_INLINE_MAX_CARDS = 500;
