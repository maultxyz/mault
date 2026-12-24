import type { PRICE_SYNC_QUEUE_STATUSES } from "../constants/queue-overview.constant";
import type { BulkJob } from "./bulk-jobs.interface";

export type PriceSyncQueueStatus = (typeof PRICE_SYNC_QUEUE_STATUSES)[number];

export interface PriceSyncQueueEntry {
  orgId: string;
  orgName: string | null;
  status: PriceSyncQueueStatus;
  attempts: number;
  repricedCardCount: number;
  pricesSyncedAt: string;
  endedAt: string | null;
}

export interface PriceSyncQueue {
  counts: Record<PriceSyncQueueStatus, number>;
  entries: PriceSyncQueueEntry[];
}

export interface QueuedBulkJob {
  orgId: string;
  orgName: string | null;
  job: BulkJob;
  updatedAt: string;
}

export interface QueueOverview {
  bulkJobs: QueuedBulkJob[];
  bulkJobCount: number;
  priceSync: PriceSyncQueue;
}
