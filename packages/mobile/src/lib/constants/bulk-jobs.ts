import type { BulkJob, BulkJobNotice } from "@magic-vault/shared";

export const BULK_JOBS_QUERY_KEY = ["bulk-jobs"] as const;
export const BACKGROUND_TASKS_PATHNAME = "/background-tasks";
export const NO_BULK_JOBS: BulkJob[] = [];
export const BULK_JOB_NOTICES_QUERY_KEY = ["bulk-job-notices"] as const;
export const NO_BULK_JOB_NOTICES: BulkJobNotice[] = [];
