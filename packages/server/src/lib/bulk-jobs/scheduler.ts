import type { BulkJobScheduler, BulkJobSchedulerOptions } from "../interfaces/bulk-jobs";

export function createBulkJobScheduler({
  maxRunningOrgs,
  runStep,
  onStepFailed,
}: BulkJobSchedulerOptions): BulkJobScheduler {
  const jobIdsByOrg = new Map<string, number[]>();
  const queuedJobIds = new Set<number>();
  const orgsWaitingForTurn: string[] = [];
  const runningTurns = new Map<string, Promise<void>>();

  const takeTurn = async (orgId: string, jobIds: number[]): Promise<void> => {
    const jobId = jobIds[0];
    let hasMoreSteps = false;
    try {
      ({ hasMoreSteps } = await runStep(jobId));
    } catch (error) {
      await onStepFailed(jobId, error).catch((failure: unknown) =>
        console.error("Couldn't record a failed background job", failure),
      );
    }
    if (!hasMoreSteps) {
      jobIds.shift();
      queuedJobIds.delete(jobId);
    }
    runningTurns.delete(orgId);
    if (jobIds.length > 0) orgsWaitingForTurn.push(orgId);
    else jobIdsByOrg.delete(orgId);
    startNextTurns();
  };

  const startNextTurns = (): void => {
    while (runningTurns.size < maxRunningOrgs) {
      const orgId = orgsWaitingForTurn.shift();
      if (orgId === undefined) return;
      runningTurns.set(orgId, takeTurn(orgId, jobIdsByOrg.get(orgId)!));
    }
  };

  return {
    enqueue: (orgId, jobId) => {
      if (queuedJobIds.has(jobId)) return;
      queuedJobIds.add(jobId);
      const jobIds = jobIdsByOrg.get(orgId);
      if (jobIds) {
        jobIds.push(jobId);
        return;
      }
      jobIdsByOrg.set(orgId, [jobId]);
      orgsWaitingForTurn.push(orgId);
      startNextTurns();
    },
    isQueued: (jobId) => queuedJobIds.has(jobId),
    whenIdle: async () => {
      while (runningTurns.size > 0) await Promise.race(runningTurns.values());
    },
  };
}
