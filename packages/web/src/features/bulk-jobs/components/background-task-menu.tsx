import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRetryBulkJob } from "@/features/bulk-jobs/api/use-retry-bulk-job";
import { useUndoReprice } from "@/features/bulk-jobs/api/use-undo-reprice";
import { bulkJobPath } from "@/features/bulk-jobs/lib/bulk-job-path";
import type { BackgroundTaskMenuProps } from "@/lib/interfaces/bulk-jobs";
import { canDismissFailedBulkJob, finishedBulkJobCount } from "@magic-vault/shared";
import {
  IconArrowBackUp,
  IconDots,
  IconExternalLink,
  IconRefresh,
  IconX,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function BackgroundTaskMenu({ job, task, onDismiss }: BackgroundTaskMenuProps) {
  const { t } = useTranslation("common");
  const { isRetrying, retry } = useRetryBulkJob(job.guid);
  const undoReprice = useUndoReprice();
  const path = job.hasFailed ? null : bulkJobPath(job);
  const undoRunId = job.hasFailed ? null : job.undoRunId;
  const label = t("bulkJobs.page.actionsFor", { task });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={label} title={label} />}
      >
        <IconDots />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {job.hasFailed && (
          <DropdownMenuItem disabled={isRetrying} onClick={() => void retry()}>
            <IconRefresh />
            {t("bulkJobs.retry")}
          </DropdownMenuItem>
        )}
        {path && (
          <DropdownMenuItem render={<Link to={path} />}>
            <IconExternalLink />
            {t("bulkJobs.open")}
          </DropdownMenuItem>
        )}
        {undoRunId && (
          <DropdownMenuItem
            disabled={undoReprice.isPending}
            onClick={() =>
              undoReprice.mutate(
                { runId: undoRunId, changedCount: finishedBulkJobCount(job) },
                { onSuccess: onDismiss },
              )
            }
          >
            <IconArrowBackUp />
            {t("bulkJobs.tray.undo")}
          </DropdownMenuItem>
        )}
        {(!job.hasFailed || canDismissFailedBulkJob(job)) && (
          <DropdownMenuItem onClick={onDismiss}>
            <IconX />
            {t("bulkJobs.tray.dismiss")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
