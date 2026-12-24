import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BULK_JOB_STATUS_BADGE_VARIANTS } from "@/lib/constants/queue-overview";
import { formatDateTime } from "@/lib/format";
import type { QueuedBulkJobsTableProps } from "@/lib/interfaces/queue-overview";
import { bulkJobLabel, bulkJobStatus } from "@magic-vault/shared";
import { IconStack2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function QueuedBulkJobsTable({ jobs, totalCount }: QueuedBulkJobsTableProps) {
  const { t } = useTranslation("admin");
  const { t: tCommon } = useTranslation("common");
  if (jobs.length === 0) return <EmptyState size="compact" icon={IconStack2} title={t("queues.tasks.empty")} />;
  return (
    <div className="flex flex-col gap-1.5">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("queues.columns.status")}</TableHead>
            <TableHead>{t("queues.columns.organization")}</TableHead>
            <TableHead>{t("queues.columns.task")}</TableHead>
            <TableHead className="text-right">{t("queues.columns.progress")}</TableHead>
            <TableHead>{t("queues.columns.startedBy")}</TableHead>
            <TableHead>{t("queues.columns.queuedAt")}</TableHead>
            <TableHead>{t("queues.columns.updatedAt")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {jobs.map(({ orgId, orgName, job, updatedAt }) => {
            const status = bulkJobStatus(job);
            return (
              <TableRow key={job.guid}>
                <TableCell>
                  <Badge variant={BULK_JOB_STATUS_BADGE_VARIANTS[status]}>
                    {tCommon(`bulkJobs.page.status.${status}`)}
                  </Badge>
                </TableCell>
                <TableCell>{orgName ?? orgId}</TableCell>
                <TableCell>
                  {tCommon(`bulkJobs.task.${bulkJobLabel(job)}`, {
                    name: job.subjectName,
                    target: job.targetName ?? "",
                  })}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {tCommon("bulkJobs.counts", { processed: job.processedCount, total: job.totalCount })}
                </TableCell>
                <TableCell>{job.startedByName ?? t("queues.unknownStarter")}</TableCell>
                <TableCell>{job.queuedAt && formatDateTime(job.queuedAt)}</TableCell>
                <TableCell>{formatDateTime(updatedAt)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {totalCount > jobs.length && (
        <p className="text-xs text-foreground/70">
          {t("queues.showingFirst", { shown: jobs.length, total: totalCount })}
        </p>
      )}
    </div>
  );
}
