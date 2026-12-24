import type { Badge } from "@/components/ui/badge";
import type { PriceSyncQueue, QueuedBulkJob } from "@magic-vault/shared";
import type { ComponentProps } from "react";

export type BadgeVariant = ComponentProps<typeof Badge>["variant"];

export interface QueuedBulkJobsTableProps {
  jobs: QueuedBulkJob[];
  totalCount: number;
}

export interface PriceSyncQueueTableProps {
  queue: PriceSyncQueue;
}
