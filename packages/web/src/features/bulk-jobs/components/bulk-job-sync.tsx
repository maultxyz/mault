import { bulkJobsKeys, retryBulkJob } from "@/features/bulk-jobs/api/bulk-jobs";
import {
  forgetBulkJobStartedHere,
  subscribeToQueuedBulkJobs,
  wasBulkJobStartedHere,
} from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { businessKeys } from "@/features/business/api/business";
import { collectionCardsKeys } from "@/features/collections/api/collection-cards";
import { storageLocationKeys } from "@/features/storage/api/storage-locations";
import { useAppStreamSource } from "@/lib/app-stream";
import { intakeLotPath } from "@/lib/constants/business";
import { toast } from "@/lib/toast";
import {
  BULK_JOB_PROGRESS_EVENT,
  bulkJobLabel,
  bulkJobsWithEvent,
  isIntakeBulkJob,
  lotsWithBulkJobEvent,
  overviewWithBulkJobEvent,
  type BulkJob,
  type BulkJobProgressEvent,
  type BusinessOverview,
  type IntakeLot,
  type IntakeLotDetail,
  type PagedList,
} from "@magic-vault/shared";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

function patchBusinessCaches(queryClient: QueryClient, event: BulkJobProgressEvent) {
  queryClient.setQueriesData<BusinessOverview>(
    { queryKey: [...businessKeys.root(), "overview"] },
    (current) => (current ? overviewWithBulkJobEvent(current, event) : current),
  );
  queryClient.setQueriesData<IntakeLot[]>(
    { queryKey: [...businessKeys.intakeRoot(), "open"] },
    (current) => (current ? lotsWithBulkJobEvent(current, event) : current),
  );
  queryClient.setQueriesData<PagedList<IntakeLot>>(
    { queryKey: [...businessKeys.intakeRoot(), "list"] },
    (current) => (current ? { ...current, items: lotsWithBulkJobEvent(current.items, event) } : current),
  );
  queryClient.setQueryData<IntakeLotDetail>(businessKeys.intakeLot(event.job.subjectGuid), (current) =>
    current ? lotsWithBulkJobEvent([current], event)[0] : current,
  );
}

function refreshAfterBulkJob(queryClient: QueryClient, job: BulkJob) {
  void queryClient.invalidateQueries({ queryKey: collectionCardsKeys.root() });
  void queryClient.invalidateQueries({ queryKey: storageLocationKeys.root() });
  if (isIntakeBulkJob(job)) {
    void queryClient.invalidateQueries({ queryKey: businessKeys.root() });
  }
}

export function BulkJobSync() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const eventSource = useAppStreamSource();
  const navigate = useNavigate();

  useEffect(
    () =>
      subscribeToQueuedBulkJobs((job) => {
        queryClient.setQueryData<BulkJob[]>(bulkJobsKeys.root(), (current) =>
          bulkJobsWithEvent(current ?? [], { job, outcome: "progress" }),
        );
        toast.info(t("bulkJobs.started"), {
          description: t("bulkJobs.startedDescription", { count: job.totalCount }),
        });
      }),
    [queryClient, t],
  );

  useEffect(() => {
    if (!eventSource) return;
    const handle = (message: Event) => {
      const event = JSON.parse((message as MessageEvent).data) as BulkJobProgressEvent;
      const { job, outcome } = event;
      queryClient.setQueryData<BulkJob[]>(bulkJobsKeys.root(), (current) =>
        bulkJobsWithEvent(current ?? [], event),
      );
      if (isIntakeBulkJob(job)) patchBusinessCaches(queryClient, event);
      if (outcome === "progress") return;
      if (outcome === "finished") refreshAfterBulkJob(queryClient, job);
      if (!wasBulkJobStartedHere(job.guid)) return;
      const names = { name: job.subjectName, target: job.targetName ?? "" };
      if (outcome === "finished") {
        forgetBulkJobStartedHere(job.guid);
        toast.success(t(`bulkJobs.finished.${bulkJobLabel(job)}`, names), {
          description: t("bulkJobs.finishedDescription", { count: job.totalCount }),
          action: isIntakeBulkJob(job)
            ? { label: t("bulkJobs.open"), onClick: () => navigate(intakeLotPath(job.subjectGuid)) }
            : undefined,
        });
        return;
      }
      toast.error(t("bulkJobs.failedTitle", { task: t(`bulkJobs.task.${bulkJobLabel(job)}`, names) }), {
        description: t("bulkJobs.failedToastDescription"),
        action: { label: t("bulkJobs.retry"), onClick: () => void retryBulkJob(job.guid) },
      });
    };
    eventSource.addEventListener(BULK_JOB_PROGRESS_EVENT, handle);
    return () => eventSource.removeEventListener(BULK_JOB_PROGRESS_EVENT, handle);
  }, [eventSource, navigate, queryClient, t]);

  return null;
}
