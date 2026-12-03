import type { BulkJob, BulkJobQueued } from "@magic-vault/shared";

const queuedJobListeners = new Set<(job: BulkJob) => void>();
const jobsStartedHere = new Set<string>();

export async function withQueuedBulkJob<TResult extends { success: boolean; data?: unknown }>(
  request: Promise<TResult>,
): Promise<TResult> {
  const result = await request;
  const job = result.success ? (result.data as BulkJobQueued | null | undefined)?.queuedJob : undefined;
  if (job) {
    jobsStartedHere.add(job.guid);
    for (const listener of queuedJobListeners) listener(job);
  }
  return result;
}

export function subscribeToQueuedBulkJobs(listener: (job: BulkJob) => void): () => void {
  queuedJobListeners.add(listener);
  return () => queuedJobListeners.delete(listener);
}

export function takeBulkJobStartedHere(guid: string): boolean {
  return jobsStartedHere.delete(guid);
}

export function wasBulkJobStartedHere(guid: string): boolean {
  return jobsStartedHere.has(guid);
}
