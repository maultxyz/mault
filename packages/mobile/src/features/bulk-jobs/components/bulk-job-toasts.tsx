import { bulkJobLabel, bulkJobsWithEvent, isIntakeBulkJob, type BulkJob } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { retryBulkJob } from "@/features/bulk-jobs/api/bulk-jobs";
import { subscribeToQueuedBulkJobs, takeBulkJobStartedHere } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { useBulkJobNotice } from "@/features/stream/api/use-app-stream";
import { BULK_JOBS_QUERY_KEY } from "@/lib/constants/bulk-jobs";

export function BulkJobToasts() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const notice = useBulkJobNotice();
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
      const message = `${t(`bulkJobs.finished.${label}`, names)}. ${t("bulkJobs.finishedDescription", { count: job.totalCount })}`;
      showToast({
        message,
        tone: "success",
        action: isIntakeBulkJob(job)
          ? {
              label: t("bulkJobs.open"),
              onPress: () => router.push({ pathname: "/business/intake/[guid]", params: { guid: job.subjectGuid } }),
            }
          : undefined,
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
  }, [notice, showToast, t]);

  return null;
}
