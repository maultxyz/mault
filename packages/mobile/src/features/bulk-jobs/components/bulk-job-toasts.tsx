import { bulkJobLabel, bulkJobsWithEvent, finishedBulkJobCount, hasScanPhotoZipDownload, type BulkJob } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { retryBulkJob } from "@/features/bulk-jobs/api/bulk-jobs";
import { useScanPhotoZipDownload } from "@/features/bulk-jobs/api/use-scan-photo-zip-download";
import { useUndoReprice } from "@/features/bulk-jobs/api/use-undo-reprice";
import { bulkJobHref } from "@/features/bulk-jobs/lib/bulk-job-href";
import { subscribeToQueuedBulkJobs, takeBulkJobStartedHere } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { useBulkJobNotice } from "@/features/stream/api/use-app-stream";
import { BULK_JOBS_QUERY_KEY } from "@/lib/constants/bulk-jobs";
import { REPRICE_UNDO_TOAST_DURATION_MS } from "@/lib/constants/business";

export function BulkJobToasts() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const notice = useBulkJobNotice();
  const { mutate: undoReprice } = useUndoReprice();
  const { mutate: downloadPhotoZip } = useScanPhotoZipDownload();
  const shownNotice = useRef(notice);

  useEffect(
    () =>
      subscribeToQueuedBulkJobs((job) => {
        queryClient.setQueryData<BulkJob[]>(BULK_JOBS_QUERY_KEY, (current) =>
          bulkJobsWithEvent(current ?? [], { job, outcome: "progress" }),
        );
        const message = `${t("bulkJobs.started")}. ${t("bulkJobs.startedDescription", { count: job.totalCount })}`;
        showToast({ message, tone: "default" });
        AccessibilityInfo.announceForAccessibility(message);
      }),
    [queryClient, showToast, t],
  );

  useEffect(() => {
    if (!notice || shownNotice.current === notice) return;
    shownNotice.current = notice;
    const { job } = notice;
    const names = { name: job.subjectName, target: job.targetName ?? "" };
    const label = bulkJobLabel(job);
    if (notice.outcome === "finished") {
      takeBulkJobStartedHere(job.guid);
      const count = finishedBulkJobCount(job);
      const message = `${t(`bulkJobs.finished.${label}`, names)}. ${t(
        job.kind === "reprice" ? "bulkJobs.tray.pricesChanged" : "bulkJobs.finishedDescription",
        { count },
      )}`;
      const href = bulkJobHref(job);
      const { undoRunId } = job;
      showToast({
        message,
        tone: "success",
        ...(undoRunId
          ? {
              durationMs: REPRICE_UNDO_TOAST_DURATION_MS,
              action: {
                label: t("bulkJobs.tray.undo"),
                onPress: () => undoReprice({ runId: undoRunId, changedCount: count }),
              },
            }
          : {
              action: hasScanPhotoZipDownload(job)
                ? { label: t("bulkJobs.download"), onPress: () => downloadPhotoZip(job.guid) }
                : href
                  ? { label: t("bulkJobs.open"), onPress: () => router.push(href) }
                  : undefined,
            }),
      });
      AccessibilityInfo.announceForAccessibility(message);
      return;
    }
    const message = `${t("bulkJobs.failedTitle", { task: t(`bulkJobs.task.${label}`, names) })}. ${t("bulkJobs.failedToastDescription")}`;
    showToast({
      message,
      tone: "destructive",
      action: { label: t("bulkJobs.retry"), onPress: () => void retryBulkJob(job.guid).catch(() => undefined) },
    });
    AccessibilityInfo.announceForAccessibility(message);
  }, [downloadPhotoZip, notice, showToast, t, undoReprice]);

  return null;
}
