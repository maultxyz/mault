import type { BulkJob } from "@magic-vault/shared";

export const BULK_JOBS_QUERY_KEY = ["bulk-jobs"] as const;
export const NO_BULK_JOBS: BulkJob[] = [];
