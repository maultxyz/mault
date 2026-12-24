import { apiGet, apiPost } from "@/lib/api/client";
import type { BulkJob, Result } from "@magic-vault/shared";

export const bulkJobsKeys = {
  root: () => ["bulk-jobs"] as const,
};

export async function getBulkJobs(): Promise<BulkJob[]> {
  const result = await apiGet<Result<BulkJob[]>>("/api/bulk-jobs");
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data;
}

export function retryBulkJob(guid: string): Promise<Result<BulkJob>> {
  return apiPost<Result<BulkJob>>(`/api/bulk-jobs/${guid}/retry`, {});
}
