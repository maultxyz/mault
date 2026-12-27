import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SettingsSection } from "@/components/settings-section";
import { SettingsHeaderTabs } from "@/components/settings-header-tabs";
import { useSettingsTab } from "@/hooks/use-settings-tab";
import { contentReportsQueryOptions } from "@/features/admin/api/content-reports";
import { ContentReportRow } from "@/features/admin/components/content-report-row";
import {
  CONTENT_REPORT_SKELETON_LINES,
  CONTENT_REPORT_SKELETON_TRAILING,
} from "@/lib/constants/skeletons";
import { CONTENT_REPORT_STATUSES } from "@magic-vault/shared";
import { IconFlag } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function ContentReportsManager() {
  const { t } = useTranslation("admin");
  const [status, setStatus] = useSettingsTab(CONTENT_REPORT_STATUSES);
  const { data: reports, isPending, isError, refetch } = useQuery(contentReportsQueryOptions(status));

  return (
    <SettingsSection heading={t("contentReports.heading")} description={t("contentReports.description")}>
      <SettingsHeaderTabs
        items={CONTENT_REPORT_STATUSES.map((key) => ({ key, label: t(`contentReports.status.${key}`) }))}
        value={status}
        onChange={setStatus}
        label={t("contentReports.statusLabel")}
      />
      {isError && (
        <LoadErrorCallout message={t("contentReports.loadFailed")} onRetry={() => void refetch()} />
      )}
      {isPending && (
        <DividedRowsSkeleton lines={CONTENT_REPORT_SKELETON_LINES} trailing={CONTENT_REPORT_SKELETON_TRAILING} />
      )}
      {reports && reports.length === 0 && (
        <EmptyState size="compact" icon={IconFlag} title={t(`contentReports.empty.${status}`)} />
      )}
      {reports && reports.length > 0 && (
        <ul className="flex flex-col divide-y divide-border">
          {reports.map((report) => (
            <ContentReportRow key={report.guid} report={report} />
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
