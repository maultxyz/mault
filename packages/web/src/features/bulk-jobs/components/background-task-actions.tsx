import { Button } from "@/components/ui/button";
import { useRetryBulkJob } from "@/features/bulk-jobs/api/use-retry-bulk-job";
import { useScanPhotoZipDownload } from "@/features/bulk-jobs/api/use-scan-photo-zip-download";
import { useUndoReprice } from "@/features/bulk-jobs/api/use-undo-reprice";
import { bulkJobPath } from "@/features/bulk-jobs/lib/bulk-job-path";
import type { BulkJobActionsProps } from "@/lib/interfaces/bulk-jobs";
import {
  bulkJobLabel,
  canDismissFailedBulkJob,
  finishedBulkJobCount,
  hasScanPhotoZipDownload,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function StoppedBulkJobActions({ job, onDismiss, showsOnlyExtraActions }: BulkJobActionsProps) {
  const { t } = useTranslation("common");
  const { isRetrying, retry } = useRetryBulkJob(job.guid);
  const task = t(`bulkJobs.task.${bulkJobLabel(job)}`, {
    name: job.subjectName,
    target: job.targetName ?? "",
  });
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button
        variant="outline"
        disabled={isRetrying}
        aria-label={t("bulkJobs.tray.retryFor", { task })}
        onClick={() => void retry()}
      >
        {t("bulkJobs.retry")}
      </Button>
      {!showsOnlyExtraActions && canDismissFailedBulkJob(job) && (
        <Button variant="ghost" aria-label={t("bulkJobs.tray.dismissFor", { task })} onClick={onDismiss}>
          {t("bulkJobs.tray.dismiss")}
        </Button>
      )}
    </div>
  );
}

export function FinishedBulkJobActions({ job, onDismiss, onOpen, showsOnlyExtraActions }: BulkJobActionsProps) {
  const { t } = useTranslation("common");
  const undoReprice = useUndoReprice();
  const photoZipDownload = useScanPhotoZipDownload();
  const task = t(`bulkJobs.finished.${bulkJobLabel(job)}`, {
    name: job.subjectName,
    target: job.targetName ?? "",
  });
  const path = bulkJobPath(job);
  const { undoRunId } = job;
  if (showsOnlyExtraActions && !undoRunId && !hasScanPhotoZipDownload(job)) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {!showsOnlyExtraActions && path && (
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link to={path} aria-label={t("bulkJobs.tray.openFor", { task })} />}
          onClick={onOpen}
        >
          {t("bulkJobs.open")}
        </Button>
      )}
      {hasScanPhotoZipDownload(job) && (
        <Button
          variant="outline"
          disabled={photoZipDownload.isPending}
          aria-label={t("bulkJobs.downloadFor", { task })}
          onClick={() => photoZipDownload.mutate(job.guid)}
        >
          {t("bulkJobs.download")}
        </Button>
      )}
      {undoRunId && (
        <Button
          variant="outline"
          disabled={undoReprice.isPending}
          onClick={() =>
            undoReprice.mutate(
              { runId: undoRunId, changedCount: finishedBulkJobCount(job) },
              { onSuccess: onDismiss },
            )
          }
        >
          {t("bulkJobs.tray.undo")}
        </Button>
      )}
      {!showsOnlyExtraActions && (
        <Button variant="ghost" aria-label={t("bulkJobs.tray.dismissFor", { task })} onClick={onDismiss}>
          {t("bulkJobs.tray.dismiss")}
        </Button>
      )}
    </div>
  );
}
