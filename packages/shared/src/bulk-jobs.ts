import { INTAKE_BULK_JOB_KINDS, PRICING_BULK_JOB_KINDS } from "./constants/bulk-jobs.constant";
import type { BusinessOverview } from "./interfaces/business.interface";
import type {
  BulkJob,
  BulkJobDestination,
  BulkJobKind,
  BulkJobLabel,
  BulkJobProgressEvent,
  BulkJobStatus,
} from "./interfaces/bulk-jobs.interface";

export function bulkJobPercent(job: Pick<BulkJob, "processedCount" | "totalCount">): number {
  if (job.totalCount <= 0) return 0;
  return Math.min(100, Math.floor((job.processedCount / job.totalCount) * 100));
}

export function bulkJobLabel(job: Pick<BulkJob, "kind" | "action">): BulkJobLabel {
  return job.kind === "collectionCards" ? (job.action ?? "condition") : job.kind;
}

export function bulkJobsWithEvent(jobs: BulkJob[], event: BulkJobProgressEvent): BulkJob[] {
  if (event.outcome === "finished") return jobs.filter((job) => job.guid !== event.job.guid);
  if (!jobs.some((job) => job.guid === event.job.guid)) return [...jobs, event.job];
  return jobs.map((job) => (job.guid === event.job.guid ? { ...job, ...event.job } : job));
}

export function bulkJobsForSubject(jobs: BulkJob[] | undefined, subjectGuid: string | null | undefined): BulkJob[] {
  return subjectGuid
    ? (jobs ?? []).filter((job) => [job.subjectGuid, job.targetGuid, job.collectionGuid].includes(subjectGuid))
    : [];
}

export function lotsWithBulkJobEvent<TLot extends { guid: string; bulkJob?: BulkJob }>(
  lots: TLot[],
  event: BulkJobProgressEvent,
): TLot[] {
  if (!lots.some((lot) => lot.guid === event.job.subjectGuid)) return lots;
  return lots.map((lot) => {
    if (lot.guid !== event.job.subjectGuid) return lot;
    if (event.outcome !== "finished") return { ...lot, bulkJob: event.job };
    const { bulkJob: _finishedJob, ...rest } = lot;
    return rest as TLot;
  });
}

export function overviewWithBulkJobEvent(
  overview: BusinessOverview,
  event: BulkJobProgressEvent,
): BusinessOverview {
  const latestOpenLots = lotsWithBulkJobEvent(overview.intake.latestOpenLots, event);
  return latestOpenLots === overview.intake.latestOpenLots
    ? overview
    : { ...overview, intake: { ...overview.intake, latestOpenLots } };
}

export function isIntakeBulkJob(job: Pick<BulkJob, "kind">): boolean {
  return (INTAKE_BULK_JOB_KINDS as readonly BulkJobKind[]).includes(job.kind);
}

export function isPricingBulkJob(job: Pick<BulkJob, "kind">): boolean {
  return (PRICING_BULK_JOB_KINDS as readonly BulkJobKind[]).includes(job.kind);
}

export function isBulkJobWaiting(job: Pick<BulkJob, "processedCount" | "hasFailed">): boolean {
  return !job.hasFailed && job.processedCount === 0;
}

export function bulkJobStatus(job: Pick<BulkJob, "processedCount" | "hasFailed">): BulkJobStatus {
  if (job.hasFailed) return "stopped";
  return isBulkJobWaiting(job) ? "waiting" : "running";
}

export function unfinishedBulkJobsAhead(jobs: BulkJob[], jobGuid: string): number {
  const unfinished = jobs.filter((job) => !job.hasFailed);
  return Math.max(unfinished.findIndex((job) => job.guid === jobGuid), 0);
}

export function canDismissFailedBulkJob(job: Pick<BulkJob, "kind" | "hasFailed">): boolean {
  const isSandboxJob = job.kind === "sandboxCopy" || job.kind === "sandboxDelete";
  return job.hasFailed && !isSandboxJob && !isIntakeBulkJob(job);
}

export function finishedBulkJobCount(job: Pick<BulkJob, "changedCount" | "totalCount">): number {
  return job.changedCount ?? job.totalCount;
}

export function bulkJobDestination(
  job: Pick<BulkJob, "kind" | "action" | "subjectGuid" | "targetGuid" | "collectionGuid">,
): BulkJobDestination | null {
  switch (job.kind) {
    case "intakeAccept":
    case "intakeTransfer":
    case "intakeCancel":
      return { page: "intakeLot", guid: job.subjectGuid };
    case "collectionCards":
      return {
        page: "collection",
        guid: job.action === "move" ? (job.targetGuid ?? job.subjectGuid) : job.subjectGuid,
      };
    case "collectionToLocation":
    case "cardsToLocation":
      return { page: "storageLocation", guid: job.subjectGuid };
    case "csvImport":
      return job.collectionGuid ? { page: "collection", guid: job.collectionGuid } : null;
    case "reprice":
    case "repriceUndo":
      return { page: "priceChanges", guid: null };
    case "cardsFromLocation":
    case "moveByRules":
    case "scanPhotoZip":
    case "sandboxCopy":
    case "sandboxDelete":
      return null;
  }
}

export function bulkJobsPercent(jobs: BulkJob[]): number | null {
  const unfinished = jobs.filter((job) => !job.hasFailed);
  if (unfinished.length === 0) return null;
  return bulkJobPercent({
    processedCount: unfinished.reduce((sum, job) => sum + job.processedCount, 0),
    totalCount: unfinished.reduce((sum, job) => sum + job.totalCount, 0),
  });
}
