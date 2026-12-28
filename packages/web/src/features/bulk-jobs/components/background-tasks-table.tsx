import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BackgroundTaskMenu } from "@/features/bulk-jobs/components/background-task-menu";
import { BULK_JOB_STATUS_BADGE_VARIANTS } from "@/lib/constants/queue-overview";
import { formatDateTime } from "@/lib/format";
import type { BackgroundTasksTableProps } from "@/lib/interfaces/bulk-jobs";
import {
  BULK_JOB_NOTICE_RETENTION_DAYS,
  BULK_JOB_STATUSES,
  bulkJobLabel,
  bulkJobPercent,
  bulkJobStatus,
  finishedBulkJobCount,
  unfinishedBulkJobsAhead,
  type BulkJob,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function BackgroundTasksTable({ tasks, userId }: BackgroundTasksTableProps) {
  const { t } = useTranslation("common");
  const { jobs, notices, dismissNotice, dismissFailedJob } = tasks;
  const namesOf = (job: BulkJob) => ({ name: job.subjectName, target: job.targetName ?? "" });
  const jobsByStatus = BULK_JOB_STATUSES.flatMap((status) =>
    jobs.filter((job) => bulkJobStatus(job) === status),
  );

  const progressOf = (job: BulkJob, task: string) => {
    const status = bulkJobStatus(job);
    if (status === "waiting") {
      const aheadCount = unfinishedBulkJobsAhead(jobs, job.guid);
      return aheadCount > 0 ? t("bulkJobs.page.ahead", { count: aheadCount }) : t("bulkJobs.page.next");
    }
    const counts = t("bulkJobs.counts", { processed: job.processedCount, total: job.totalCount });
    if (status === "stopped") return counts;
    return (
      <div className="flex items-center gap-2">
        <Progress
          aria-label={task}
          aria-valuetext={`${bulkJobPercent(job)}%`}
          value={job.processedCount}
          max={Math.max(job.totalCount, 1)}
          size="sm"
          className="w-32"
        />
        {counts}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Table aria-label={t("bulkJobs.page.title")}>
        <TableHeader>
          <TableRow>
            <TableHead>{t("bulkJobs.page.columns.status")}</TableHead>
            <TableHead className="w-full">{t("bulkJobs.page.columns.task")}</TableHead>
            <TableHead>{t("bulkJobs.page.columns.progress")}</TableHead>
            <TableHead>{t("bulkJobs.page.columns.startedBy")}</TableHead>
            <TableHead>{t("bulkJobs.page.columns.queuedAt")}</TableHead>
            <TableHead>{t("bulkJobs.page.columns.finishedAt")}</TableHead>
            <TableHead>
              <span className="sr-only">{t("bulkJobs.page.columns.actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobsByStatus.map((job) => {
            const status = bulkJobStatus(job);
            const task = t(`bulkJobs.task.${bulkJobLabel(job)}`, namesOf(job));
            return (
              <TableRow key={job.guid}>
                <TableCell>
                  <Badge variant={BULK_JOB_STATUS_BADGE_VARIANTS[status]}>
                    {t(`bulkJobs.page.status.${status}`)}
                  </Badge>
                </TableCell>
                <TableCell className="min-w-48 whitespace-normal">{task}</TableCell>
                <TableCell className="tabular-nums">{progressOf(job, task)}</TableCell>
                <TableCell>
                  {userId !== null && job.startedByUserId === userId
                    ? t("bulkJobs.page.you")
                    : job.startedByName}
                </TableCell>
                <TableCell>{job.queuedAt && formatDateTime(job.queuedAt)}</TableCell>
                <TableCell />
                <TableCell>
                  {status === "stopped" && (
                    <BackgroundTaskMenu job={job} task={task} onDismiss={() => dismissFailedJob(job.guid)} />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
          {notices.map(({ job, finishedAt }) => (
            <TableRow key={job.guid}>
              <TableCell>
                <Badge variant="success">{t("bulkJobs.page.status.finished")}</Badge>
              </TableCell>
              <TableCell className="min-w-48 whitespace-normal">
                {t(`bulkJobs.finished.${bulkJobLabel(job)}`, namesOf(job))}
              </TableCell>
              <TableCell className="tabular-nums">
                {t(job.kind === "reprice" ? "bulkJobs.tray.pricesChanged" : "bulkJobs.finishedDescription", {
                  count: finishedBulkJobCount(job),
                })}
              </TableCell>
              <TableCell>{t("bulkJobs.page.you")}</TableCell>
              <TableCell>{job.queuedAt && formatDateTime(job.queuedAt)}</TableCell>
              <TableCell>{formatDateTime(finishedAt)}</TableCell>
              <TableCell>
                <BackgroundTaskMenu
                  job={job}
                  task={t(`bulkJobs.finished.${bulkJobLabel(job)}`, namesOf(job))}
                  onDismiss={() => dismissNotice(job.guid)}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {notices.length > 0 && (
        <p className="text-xs text-foreground/70">
          {t("bulkJobs.page.finishedHint", { days: BULK_JOB_NOTICE_RETENTION_DAYS })}
        </p>
      )}
    </div>
  );
}
