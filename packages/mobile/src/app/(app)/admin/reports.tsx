import { CONTENT_REPORT_STATUSES, type ContentReport, type ContentReportStatus } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { TabStrip } from "@/components/ui/tab-strip";
import { useToast } from "@/components/ui/toast-provider";
import { contentReportsQueryOptions, resolveContentReport } from "@/features/admin/api/staff";
import { ContentReportCard } from "@/features/admin/components/content-report-card";
import { StaffToolsGate } from "@/features/admin/components/staff-tools-gate";
import { ADMIN_CONTENT_REPORTS_QUERY_KEY } from "@/lib/constants/admin-staff";
import { errorMessageWithReason } from "@/lib/error-reason";

function ReportsScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [status, setStatus] = useState<ContentReportStatus>("open");
  const reports = useQuery(contentReportsQueryOptions(status));
  const openReportsKey = contentReportsQueryOptions("open").queryKey;

  const resolve = useMutation({
    mutationFn: (report: ContentReport) => resolveContentReport(report.guid),
    onSuccess: (_, resolved) => {
      queryClient.setQueryData(openReportsKey, (current) => current?.filter((report) => report.guid !== resolved.guid));
      showToast({ message: t("admin.reports.resolved"), tone: "success" });
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("admin.reports.resolveFailed"), error, t), tone: "destructive" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_CONTENT_REPORTS_QUERY_KEY }),
  });

  return (
    <Screen
      onRefresh={() => reports.refetch()}
      header={
        <PageHeader
          title={t("admin.sections.reports.title")}
          onBack={() => router.back()}
          tabs={
            <TabStrip<ContentReportStatus>
              value={status}
              onChange={setStatus}
              items={CONTENT_REPORT_STATUSES.map((value) => ({ value, label: t(`admin.reports.status.${value}`) }))}
            />
          }
        />
      }
    >
      <AppText size="sm" tone="secondary">
        {t("admin.reports.description")}
      </AppText>
      {reports.isPending ? (
        <ListSkeleton rows={4} leading="none" hasSubtitle subtitleLines={2} />
      ) : reports.isError && !reports.data ? (
        <QueryErrorState
          title={t("admin.reports.loadFailed")}
          error={reports.error}
          onRetry={() => void reports.refetch()}
          isRetrying={reports.isFetching}
        />
      ) : reports.data?.length === 0 ? (
        <EmptyState icon="flag" title={t(`admin.reports.empty.${status}`)} />
      ) : (
        (reports.data ?? []).map((report) => (
          <ContentReportCard
            key={report.guid}
            report={report}
            isResolving={resolve.isPending && resolve.variables.guid === report.guid}
            onResolve={(target) => {
              if (!resolve.isPending) resolve.mutate(target);
            }}
          />
        ))
      )}
    </Screen>
  );
}

export default function AdminReportsRoute() {
  return (
    <StaffToolsGate>
      <ReportsScreen />
    </StaffToolsGate>
  );
}
