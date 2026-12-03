import type { BulkJob, Result } from "@magic-vault/shared";
import { apiGet, apiPost, unwrap } from "@/lib/api/client";

export function fetchBulkJobs(): Promise<BulkJob[]> {
  return unwrap(apiGet<Result<BulkJob[]>>("/api/bulk-jobs"));
}

export function retryBulkJob(guid: string): Promise<BulkJob> {
  return unwrap(apiPost<Result<BulkJob>>(`/api/bulk-jobs/${guid}/retry`, {}));
}
