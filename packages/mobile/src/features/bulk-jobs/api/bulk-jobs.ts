import type { BulkJob, BulkJobNotice, Result } from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, unwrap } from "@/lib/api/client";

export function fetchBulkJobs(): Promise<BulkJob[]> {
  return unwrap(apiGet<Result<BulkJob[]>>("/api/bulk-jobs"));
}

export function retryBulkJob(guid: string): Promise<BulkJob> {
  return unwrap(apiPost<Result<BulkJob>>(`/api/bulk-jobs/${guid}/retry`, {}));
}

export function fetchBulkJobNotices(): Promise<BulkJobNotice[]> {
  return unwrap(apiGet<Result<BulkJobNotice[]>>("/api/bulk-jobs/notices"));
}

export async function dismissBulkJobNotice(guid: string): Promise<void> {
  const result = await apiDelete<Result<null>>(`/api/bulk-jobs/notices/${guid}`);
  if (!result.success) throw new Error(result.message);
}

export async function dismissFailedBulkJob(guid: string): Promise<void> {
  const result = await apiDelete<Result<null>>(`/api/bulk-jobs/${guid}`);
  if (!result.success) throw new Error(result.message);
}
