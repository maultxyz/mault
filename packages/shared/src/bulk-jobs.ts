import { INTAKE_BULK_JOB_KINDS } from "./constants/bulk-jobs.constant";
import type { BusinessOverview } from "./interfaces/business.interface";
import type {
  BulkJob,
  BulkJobKind,
  BulkJobLabel,
  BulkJobProgressEvent,
} from "./interfaces/bulk-jobs.interface";

export function bulkJobPercent(job: Pick<BulkJob, "processedCount" | "totalCount">): number {
  if (job.totalCount <= 0) return 0;
  return Math.min(100, Math.floor((job.processedCount / job.totalCount) * 100));
}

export function bulkJobLabel(job: Pick<BulkJob, "kind" | "action">): BulkJobLabel {
  return job.kind === "collectionCards" ? (job.action ?? "condition") : job.kind;
}

export function bulkJobsWithEvent(jobs: BulkJob[], event: BulkJobProgressEvent): BulkJob[] {
  const others = jobs.filter((job) => job.guid !== event.job.guid);
  return event.outcome === "finished" ? others : [...others, event.job];
}

export function bulkJobsForSubject(jobs: BulkJob[] | undefined, subjectGuid: string | null | undefined): BulkJob[] {
  return subjectGuid
    ? (jobs ?? []).filter((job) => job.subjectGuid === subjectGuid || job.targetGuid === subjectGuid)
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
