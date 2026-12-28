import { Progress } from "@/components/ui/progress";
import {
  FinishedBulkJobActions,
  StoppedBulkJobActions,
} from "@/features/bulk-jobs/components/background-task-actions";
import { ALERT_SEVERITY_ICON_CLASS } from "@/lib/constants/colors";
import { formatDateTime } from "@/lib/format";
import type {
  BulkJobNoticeTrayRowProps,
  BulkJobTrayRowProps,
} from "@/lib/interfaces/bulk-jobs";
import { cn } from "@/lib/utils";
import {
  bulkJobLabel,
  bulkJobPercent,
  finishedBulkJobCount,
  isBulkJobWaiting,
} from "@magic-vault/shared";
import { IconAlertTriangle, IconCircleCheck, IconClock, IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BulkJobTrayRow({ job, detail, onDismiss }: BulkJobTrayRowProps) {
  const { t } = useTranslation("common");
  const names = { name: job.subjectName, target: job.targetName ?? "" };
  const task = t(`bulkJobs.task.${bulkJobLabel(job)}`, names);
  const counts = t("bulkJobs.counts", { processed: job.processedCount, total: job.totalCount });

  if (job.hasFailed) {
    return (
      <li className="flex items-start gap-2.5 rounded-md p-2 hover:bg-foreground/6">
        <IconAlertTriangle
          aria-hidden
          className={cn("mt-0.5 size-4 shrink-0", ALERT_SEVERITY_ICON_CLASS.danger)}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-sm text-foreground">{t("bulkJobs.failedTitle", { task })}</span>
          <span className="text-xs text-foreground/70 tabular-nums">{counts}</span>
          {detail && <span className="text-xs text-foreground/70">{detail}</span>}
          {onDismiss && <StoppedBulkJobActions job={job} onDismiss={onDismiss} />}
        </div>
      </li>
    );
  }

  const isWaiting = isBulkJobWaiting(job);
  return (
    <li className="flex items-start gap-2.5 rounded-md p-2">
      {isWaiting ? (
        <IconClock aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
      ) : (
        <IconLoader2
          aria-hidden
          className={cn(
            "mt-0.5 size-4 shrink-0 animate-spin motion-reduce:animate-none",
            ALERT_SEVERITY_ICON_CLASS.info,
          )}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-sm text-foreground">{task}</span>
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
        {detail && <span className="text-xs text-foreground/70">{detail}</span>}
      </div>
    </li>
  );
}

export function BulkJobNoticeTrayRow({ notice, onDismiss, onOpen }: BulkJobNoticeTrayRowProps) {
  const { t } = useTranslation("common");
  const { job, finishedAt } = notice;
  const names = { name: job.subjectName, target: job.targetName ?? "" };
  const label = bulkJobLabel(job);
  const task = t(`bulkJobs.finished.${label}`, names);
  const count = finishedBulkJobCount(job);
  return (
    <li className="flex items-start gap-2.5 rounded-md p-2 hover:bg-foreground/6">
      <IconCircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success-foreground" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-sm text-foreground">{task}</span>
        <span className="text-xs text-foreground/70 tabular-nums">
          {t(label === "reprice" ? "bulkJobs.tray.pricesChanged" : "bulkJobs.finishedDescription", { count })}{" "}
          {formatDateTime(finishedAt)}
        </span>
        <FinishedBulkJobActions job={job} onDismiss={onDismiss} onOpen={onOpen} />
      </div>
    </li>
  );
}
