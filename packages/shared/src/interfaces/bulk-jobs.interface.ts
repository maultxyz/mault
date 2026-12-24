import type {
  BULK_COLLECTION_CARD_ACTIONS,
  BULK_JOB_KINDS,
} from "../constants/bulk-jobs.constant";

export type BulkJobKind = (typeof BULK_JOB_KINDS)[number];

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
}

export type BulkJobOutcome = "progress" | "finished" | "failed";

export interface BulkJobProgressEvent {
  job: BulkJob;
  outcome: BulkJobOutcome;
}

export interface BulkJobQueued {
  queuedJob?: BulkJob;
}
