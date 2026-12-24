import type { BadgeVariant } from "@/lib/interfaces/queue-overview";
import type { BulkJobStatus, PriceSyncQueueStatus } from "@magic-vault/shared";

export const QUEUE_OVERVIEW_QUERY_KEY = ["admin", "queues"] as const;

export const BULK_JOB_STATUS_BADGE_VARIANTS: Record<BulkJobStatus, BadgeVariant> = {
  stopped: "destructive",
  running: "info",
  waiting: "secondary",
};

export const PRICE_SYNC_QUEUE_BADGE_VARIANTS: Record<PriceSyncQueueStatus, BadgeVariant> = {
  failed: "destructive",
  running: "info",
  waiting: "secondary",
  finished: "success",
};
