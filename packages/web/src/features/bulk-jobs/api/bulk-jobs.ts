import { apiDelete, apiGet, apiPost } from "@/lib/api/client";
import type { BulkJob, BulkJobNotice, Result } from "@magic-vault/shared";

export const bulkJobsKeys = {
  root: () => ["bulk-jobs"] as const,
  notices: () => ["bulk-job-notices"] as const,
};

export async function getBulkJobs(): Promise<BulkJob[]> {
  const result = await apiGet<Result<BulkJob[]>>("/api/bulk-jobs");
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data;
}

export function retryBulkJob(guid: string): Promise<Result<BulkJob>> {
  return apiPost<Result<BulkJob>>(`/api/bulk-jobs/${guid}/retry`, {});
}

export async function getBulkJobNotices(): Promise<BulkJobNotice[]> {
  const result = await apiGet<Result<BulkJobNotice[]>>("/api/bulk-jobs/notices");
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data;
}

export function dismissBulkJobNotice(guid: string): Promise<Result<null>> {
  return apiDelete<Result<null>>(`/api/bulk-jobs/notices/${guid}`);
}

export function dismissFailedBulkJob(guid: string): Promise<Result<null>> {
  return apiDelete<Result<null>>(`/api/bulk-jobs/${guid}`);
}
