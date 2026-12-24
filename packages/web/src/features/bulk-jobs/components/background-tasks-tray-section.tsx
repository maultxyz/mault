import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { retryBulkJob } from "@/features/bulk-jobs/api/bulk-jobs";
import { useUndoReprice } from "@/features/bulk-jobs/api/use-undo-reprice";
import { bulkJobPath } from "@/features/bulk-jobs/lib/bulk-job-path";
import { ALERT_SEVERITY_ICON_CLASS } from "@/lib/constants/colors";
import { formatDateTime } from "@/lib/format";
import type {
  BackgroundTasksTraySectionProps,
  BulkJobNoticeTrayRowProps,
  BulkJobTrayRowProps,
} from "@/lib/interfaces/bulk-jobs";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  bulkJobLabel,
  bulkJobPercent,
  canDismissFailedBulkJob,
  finishedBulkJobCount,
  isBulkJobWaiting,
} from "@magic-vault/shared";
import { IconAlertTriangle, IconCircleCheck, IconClock, IconLoader2 } from "@tabler/icons-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function BulkJobTrayRow({ job, onDismiss }: BulkJobTrayRowProps) {
  const { t } = useTranslation("common");
  const [isRetrying, setIsRetrying] = useState(false);
  const names = { name: job.subjectName, target: job.targetName ?? "" };
  const task = t(`bulkJobs.task.${bulkJobLabel(job)}`, names);
  const counts = t("bulkJobs.counts", { processed: job.processedCount, total: job.totalCount });
  const retry = async () => {
    setIsRetrying(true);
    const result = await retryBulkJob(job.guid).catch(() => null);
    setIsRetrying(false);
    if (!result?.success) toast.error(result?.message ?? t("bulkJobs.retryFailed"));
  };

  if (job.hasFailed) {
    return (
      <li className="flex items-start gap-2 rounded-md p-2 hover:bg-foreground/6">
        <IconAlertTriangle
          aria-hidden
          className={cn("mt-0.5 size-3.5 shrink-0", ALERT_SEVERITY_ICON_CLASS.danger)}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-foreground">{t("bulkJobs.failedTitle", { task })}</span>
          <span className="text-xs text-foreground/70 tabular-nums">{counts}</span>
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant="outline"
              disabled={isRetrying}
              aria-label={t("bulkJobs.tray.retryFor", { task })}
              onClick={() => void retry()}
            >
              {t("bulkJobs.retry")}
            </Button>
            {canDismissFailedBulkJob(job) && (
              <Button variant="ghost" aria-label={t("bulkJobs.tray.dismissFor", { task })} onClick={onDismiss}>
                {t("bulkJobs.tray.dismiss")}
              </Button>
            )}
          </div>
        </div>
      </li>
    );
  }

  const isWaiting = isBulkJobWaiting(job);
  return (
    <li className="flex items-start gap-2 rounded-md p-2">
      {isWaiting ? (
        <IconClock aria-hidden className="mt-0.5 size-3.5 shrink-0 text-foreground/70" />
      ) : (
        <IconLoader2
          aria-hidden
          className={cn(
            "mt-0.5 size-3.5 shrink-0 animate-spin motion-reduce:animate-none",
            ALERT_SEVERITY_ICON_CLASS.info,
          )}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-foreground">{task}</span>
        {isWaiting ? (
          <span className="text-xs text-foreground/70">{t("bulkJobs.tray.waiting")}</span>
        ) : (
          <>
            <Progress
              aria-label={task}
              aria-valuetext={`${bulkJobPercent(job)}%`}
              value={job.processedCount}
              max={Math.max(job.totalCount, 1)}
              size="sm"
            />
            <span className="text-xs text-foreground/70 tabular-nums">{counts}</span>
          </>
        )}
      </div>
    </li>
  );
}

function BulkJobNoticeTrayRow({ notice, onDismiss, onNavigate }: BulkJobNoticeTrayRowProps) {
  const { t } = useTranslation("common");
  const undoReprice = useUndoReprice();
  const { job, finishedAt } = notice;
  const names = { name: job.subjectName, target: job.targetName ?? "" };
  const label = bulkJobLabel(job);
  const task = t(`bulkJobs.finished.${label}`, names);
  const count = finishedBulkJobCount(job);
  const path = bulkJobPath(job);
  const { undoRunId } = job;
  return (
    <li className="flex items-start gap-2 rounded-md p-2 hover:bg-foreground/6">
      <IconCircleCheck aria-hidden className="mt-0.5 size-3.5 shrink-0 text-success-foreground" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-foreground">{task}</span>
        <span className="text-xs text-foreground/70 tabular-nums">
          {t(label === "reprice" ? "bulkJobs.tray.pricesChanged" : "bulkJobs.finishedDescription", { count })}{" "}
          {formatDateTime(finishedAt)}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {path && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to={path} aria-label={t("bulkJobs.tray.openFor", { task })} />}
              onClick={() => {
                onDismiss();
                onNavigate();
              }}
            >
              {t("bulkJobs.open")}
            </Button>
          )}
          {undoRunId && (
            <Button
              variant="outline"
              disabled={undoReprice.isPending}
              onClick={() => undoReprice.mutate({ runId: undoRunId, changedCount: count }, { onSuccess: onDismiss })}
            >
              {t("bulkJobs.tray.undo")}
            </Button>
          )}
          <Button variant="ghost" aria-label={t("bulkJobs.tray.dismissFor", { task })} onClick={onDismiss}>
            {t("bulkJobs.tray.dismiss")}
          </Button>
        </div>
      </div>
    </li>
  );
}

export function BackgroundTasksTraySection({ tasks, onNavigate }: BackgroundTasksTraySectionProps) {
  const { t } = useTranslation("common");
  const headingId = useId();
  const { jobs, notices, dismissNotice, dismissFailedJob } = tasks;
  if (jobs.length === 0 && notices.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-0.5">
      <h3
        id={headingId}
        className="px-1 pt-1 text-xs font-medium tracking-wide text-foreground/70 uppercase"
      >
        {t("bulkJobs.tray.heading")}
      </h3>
      <ul className="flex flex-col gap-0.5">
        {jobs.map((job) => (
          <BulkJobTrayRow key={job.guid} job={job} onDismiss={() => dismissFailedJob(job.guid)} />
        ))}
        {notices.map((notice) => (
          <BulkJobNoticeTrayRow
            key={notice.job.guid}
            notice={notice}
            onDismiss={() => dismissNotice(notice.job.guid)}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </section>
  );
}
