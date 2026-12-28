import {
  BULK_JOB_NOTICE_RETENTION_DAYS,
  BULK_JOB_STATUSES,
  bulkJobStatus,
  unfinishedBulkJobsAhead,
  type BulkJob,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { useBackgroundTasks } from "@/features/bulk-jobs/api/use-background-tasks";
import { useBulkJobsQuery } from "@/features/bulk-jobs/api/use-bulk-jobs";
import { BulkJobAlert, BulkJobNoticeAlert } from "@/features/bulk-jobs/components/background-tasks-alerts";
import { bulkJobHref } from "@/features/bulk-jobs/lib/bulk-job-href";
import { useSession } from "@/lib/auth/session";
import { BULK_JOB_NOTICES_QUERY_KEY } from "@/lib/constants/bulk-jobs";
import { SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";

export default function BackgroundTasksScreen() {
  const { t, i18n } = useTranslation();
  const { user } = useSession();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();
  const query = useBulkJobsQuery({ refetchesOnMount: true });
  const { jobs, notices, dismissNotice, dismissFailedJob } = useBackgroundTasks();

  const detailOf = (job: BulkJob) => {
    const starter =
      userId !== null && job.startedByUserId === userId
        ? t("bulkJobs.page.startedByYou")
        : job.startedByName && t("bulkJobs.page.startedBy", { name: job.startedByName });
    const aheadCount = unfinishedBulkJobsAhead(jobs, job.guid);
    const place =
      bulkJobStatus(job) === "waiting" &&
      (aheadCount > 0 ? t("bulkJobs.page.ahead", { count: aheadCount }) : t("bulkJobs.page.next"));
    const queuedAt =
      job.queuedAt && t("bulkJobs.page.queuedAt", { time: formatDateTime(job.queuedAt, i18n.language) });
    return [place, starter, queuedAt].filter(Boolean).join(" · ");
  };
  const refresh = () =>
    Promise.all([query.refetch(), queryClient.refetchQueries({ queryKey: BULK_JOB_NOTICES_QUERY_KEY })]);

  return (
    <Screen
      onRefresh={refresh}
      header={
        <PageHeader
          title={t("bulkJobs.page.title")}
          subtitle={t("bulkJobs.page.description")}
          onBack={() => router.back()}
        />
      }
    >
      {query.isError && jobs.length === 0 ? (
        <QueryErrorState
          title={t("bulkJobs.page.loadFailed")}
          error={query.error}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      ) : query.isLoading ? (
        <ListSkeleton leading="none" />
      ) : jobs.length === 0 && notices.length === 0 ? (
        <EmptyState
          icon="clock"
          title={t("bulkJobs.page.empty")}
          description={t("bulkJobs.page.emptyDescription")}
        />
      ) : (
        <>
          {BULK_JOB_STATUSES.map((status) => {
            const jobsWithStatus = jobs.filter((job) => bulkJobStatus(job) === status);
            if (jobsWithStatus.length === 0) return null;
            return (
              <View key={status} style={{ gap: SPACING.sm }}>
                <SectionHeader
                  title={t("bulkJobs.page.statusCount", {
                    status: t(`bulkJobs.page.status.${status}`),
                    total: jobsWithStatus.length,
                  })}
                />
                {jobsWithStatus.map((job) => (
                  <BulkJobAlert
                    key={job.guid}
                    job={job}
                    detail={detailOf(job)}
                    onDismiss={() => dismissFailedJob(job.guid)}
                  />
                ))}
              </View>
            );
          })}
          {notices.length > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader
                title={t("bulkJobs.page.statusCount", {
                  status: t("bulkJobs.page.status.finished"),
                  total: notices.length,
                })}
              />
              <AppText size="xs" tone="secondary">
                {t("bulkJobs.page.finishedDescription", { days: BULK_JOB_NOTICE_RETENTION_DAYS })}
              </AppText>
              {notices.map((notice) => (
                <BulkJobNoticeAlert
                  key={notice.job.guid}
                  notice={notice}
                  onDismiss={() => dismissNotice(notice.job.guid)}
                  onOpen={() => {
                    const href = bulkJobHref(notice.job);
                    if (href) router.push(href);
                  }}
                />
              ))}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}
