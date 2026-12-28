import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SettingsSection, SettingsSections } from "@/components/settings-section";
import { useBackgroundTasks } from "@/features/bulk-jobs/api/use-background-tasks";
import { bulkJobsQueryOptions } from "@/features/bulk-jobs/api/use-bulk-jobs";
import {
  BulkJobNoticeTrayRow,
  BulkJobTrayRow,
} from "@/features/bulk-jobs/components/background-task-rows";
import { BackgroundTasksTable } from "@/features/bulk-jobs/components/background-tasks-table";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useAuthSession } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import {
  BULK_JOB_NOTICE_RETENTION_DAYS,
  BULK_JOB_STATUSES,
  bulkJobStatus,
  unfinishedBulkJobsAhead,
  type BulkJob,
} from "@magic-vault/shared";
import { IconStack2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function BackgroundTasksList() {
  const { t } = useTranslation("common");
  const { data: session } = useAuthSession();
  const userId = session?.user?.id ?? null;
  const isMobile = useIsMobile();
  const tasks = useBackgroundTasks();
  const { jobs, notices, dismissNotice, dismissFailedJob } = tasks;
  const { isLoading, isError, refetch } = useQuery({
    ...bulkJobsQueryOptions(useFeatureFlag("backgroundBulkActions")),
    refetchOnMount: "always",
  });

  const detailOf = (job: BulkJob) => {
    const starter =
      userId !== null && job.startedByUserId === userId
        ? t("bulkJobs.page.startedByYou")
        : job.startedByName && t("bulkJobs.page.startedBy", { name: job.startedByName });
    const aheadCount = unfinishedBulkJobsAhead(jobs, job.guid);
    const place =
      bulkJobStatus(job) === "waiting" &&
      (aheadCount > 0 ? t("bulkJobs.page.ahead", { count: aheadCount }) : t("bulkJobs.page.next"));
    const queuedAt = job.queuedAt && t("bulkJobs.page.queuedAt", { time: formatDateTime(job.queuedAt) });
    return [place, starter, queuedAt].filter(Boolean).join(" · ");
  };

  if (isError && jobs.length === 0) {
    return <LoadErrorCallout message={t("bulkJobs.page.loadFailed")} onRetry={() => void refetch()} />;
  }
  if (isLoading) return <DividedRowsSkeleton className="rounded-card border bg-card" />;
  if (jobs.length === 0 && notices.length === 0) {
    return (
      <EmptyState
        icon={IconStack2}
        title={t("bulkJobs.page.empty")}
        description={t("bulkJobs.page.emptyDescription")}
      />
    );
  }
  if (!isMobile) return <BackgroundTasksTable tasks={tasks} userId={userId} />;
  return (
    <SettingsSections>
      {BULK_JOB_STATUSES.map((status) => {
        const jobsWithStatus = jobs.filter((job) => bulkJobStatus(job) === status);
        if (jobsWithStatus.length === 0) return null;
        return (
          <SettingsSection
            key={status}
            heading={t("bulkJobs.page.statusCount", {
              status: t(`bulkJobs.page.status.${status}`),
              total: jobsWithStatus.length,
            })}
          >
            <ul className="flex flex-col divide-y divide-border">
              {jobsWithStatus.map((job) => (
                <BulkJobTrayRow
                  key={job.guid}
                  job={job}
                  detail={detailOf(job)}
                  onDismiss={() => dismissFailedJob(job.guid)}
                />
              ))}
            </ul>
          </SettingsSection>
        );
      })}
      {notices.length > 0 && (
        <SettingsSection
          heading={t("bulkJobs.page.statusCount", {
            status: t("bulkJobs.page.status.finished"),
            total: notices.length,
          })}
          description={t("bulkJobs.page.finishedDescription", { days: BULK_JOB_NOTICE_RETENTION_DAYS })}
        >
          <ul className="flex flex-col divide-y divide-border">
            {notices.map((notice) => (
              <BulkJobNoticeTrayRow
                key={notice.job.guid}
                notice={notice}
                onDismiss={() => dismissNotice(notice.job.guid)}
              />
            ))}
          </ul>
        </SettingsSection>
      )}
    </SettingsSections>
  );
}
