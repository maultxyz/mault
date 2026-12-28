import type {
  BULK_COLLECTION_CARD_ACTIONS,
  BULK_JOB_KINDS,
  BULK_JOB_STATUSES,
} from "../constants/bulk-jobs.constant";

export type BulkJobKind = (typeof BULK_JOB_KINDS)[number];

export type BulkJobStatus = (typeof BULK_JOB_STATUSES)[number];

export type BulkCollectionCardAction = (typeof BULK_COLLECTION_CARD_ACTIONS)[number];

export type BulkJobLabel = Exclude<BulkJobKind, "collectionCards"> | BulkCollectionCardAction;

export interface BulkJob {
  guid: string;
  kind: BulkJobKind;
  action: BulkCollectionCardAction | null;
  subjectGuid: string;
  subjectName: string;
  targetGuid: string | null;
  targetName: string | null;
  processedCount: number;
  totalCount: number;
  hasFailed: boolean;
  collectionGuid?: string | null;
  startedByUserId?: string | null;
  startedByName?: string | null;
  queuedAt?: string;
  changedCount?: number | null;
  undoRunId?: string | null;
}

export interface BulkJobNotice {
  job: BulkJob;
  finishedAt: string;
}

export interface BulkJobDestination {
  page: "intakeLot" | "collection" | "storageLocation" | "priceChanges";
  guid: string | null;
}

export type BulkJobOutcome = "progress" | "finished" | "failed";

export interface BulkJobProgressEvent {
  job: BulkJob;
  outcome: BulkJobOutcome;
}

export interface BulkJobQueued {
  queuedJob?: BulkJob;
}
