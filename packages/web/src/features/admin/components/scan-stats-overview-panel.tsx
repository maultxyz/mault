import { LoadErrorCallout } from "@/components/load-error-callout";
import { SettingsSection } from "@/components/settings-section";
import { ActiveScanSessionsDrawer } from "@/features/admin/components/active-scan-sessions-drawer";
import { StatGroup } from "@/components/stat-group";
import {
  getActiveScanning,
  getAdminScanMetrics,
  getScanVectorizeStats,
} from "@/lib/api/admin";
import {
  ACTIVE_SCANNING_REFRESH_MS,
  SCAN_METRICS_REFRESH_MS,
  SCAN_VECTORIZE_STATS_REFRESH_MS,
} from "@/lib/constants/admin";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ScanStatsOverviewPanel() {
  const { t } = useTranslation("admin");
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const openSessions = () => setSessionsOpen(true);

  const activeQuery = useQuery({
    queryKey: ["admin", "active-scanning"],
    queryFn: () => getActiveScanning().then((r) => r.data),
    refetchInterval: ACTIVE_SCANNING_REFRESH_MS,
  });

  const metricsQuery = useQuery({
    queryKey: ["admin", "scan-metrics"],
    queryFn: () => getAdminScanMetrics().then((r) => r.data),
    refetchInterval: SCAN_METRICS_REFRESH_MS,
  });

  const vectorizeQuery = useQuery({
    queryKey: ["admin", "scan-vectorize-stats"],
    queryFn: () => getScanVectorizeStats().then((r) => r.data),
    refetchInterval: SCAN_VECTORIZE_STATS_REFRESH_MS,
  });

  const active = activeQuery.data;
  const metrics = metricsQuery.data;
  const vectorize = vectorizeQuery.data;
  const failedQueries = [activeQuery, metricsQuery, vectorizeQuery].filter(
    (query) => query.isError && !query.data,
  );
  const retryFailed = () => {
    for (const query of failedQueries) void query.refetch();
  };

  const minutes = active?.windowMinutes ?? 5;
  const percent = (value: number | null | undefined) =>
    value != null ? t("metricsStats.percentValue", { percent: value }) : null;

  const activeTiles = (
    [
      ["scanners", active?.scanners],
      ["sessions", active?.sessions],
      ["orgs", active?.orgs],
      ["connectedSorters", active?.connectedSorters],
      ["recentScans", active?.recentScans],
    ] as const
  ).map(([key, value]) => ({
    key,
    tone: "activity" as const,
    label: t(`activeScanning.${key}`, { minutes }),
    value,
    onClick:
      key === "scanners" || key === "sessions" || key === "orgs"
        ? openSessions
        : undefined,
  }));

  const allTimeTiles = [
    { key: "totalScanned", tone: "activity" as const, value: metrics?.totalScanned },
    { key: "matched", tone: "cards" as const, value: metrics?.matched },
    { key: "unidentified", tone: metrics?.unidentified ? ("attention" as const) : undefined, value: metrics?.unidentified },
    { key: "matchRate", tone: "cards" as const, value: percent(metrics?.matchRate) },
    {
      key: "averageMatchPercent",
      tone: "cards" as const,
      value: percent(metrics?.averageMatchPercent),
    },
    { key: "corrected", tone: "special" as const, value: metrics?.corrected },
    { key: "multipleMatches", tone: "special" as const, value: metrics?.multipleMatches },
  ].map((tile) => ({
    ...tile,
    label: t(`metricsStats.${tile.key}Label`),
  }));

  const vectorizeTotal = (vectorize?.server ?? 0) + (vectorize?.web ?? 0);
  const vectorizeTiles = (["server", "web"] as const).map((key) => {
    const count = vectorize?.[key];
    return {
      key,
      tone: "cards" as const,
      label: t(`scanVectorizeStats.${key}Label`),
      value: count,
      detail:
        count != null && vectorizeTotal > 0
          ? t("scanVectorizeStats.percentOfTotal", {
              percent: Math.round((count / vectorizeTotal) * 100),
            })
          : null,
    };
  });

  return (
    <SettingsSection
      heading={t("metricsStats.heading")}
      description={t("metricsStats.description", { minutes })}
    >
      <div className="flex flex-col gap-3 md:gap-2">
        {failedQueries.length > 0 && (
          <LoadErrorCallout
            message={t("metricsStats.loadFailed")}
            onRetry={retryFailed}
          />
        )}
        <StatGroup
          heading={t("activeScanning.heading")}
          tiles={activeTiles}
          live={(active?.scanners ?? 0) > 0}
        />
        <ActiveScanSessionsDrawer
          open={sessionsOpen}
          onOpenChange={setSessionsOpen}
        />
        <StatGroup
          heading={t("metricsStats.allTimeHeading")}
          tiles={allTimeTiles}
        />
        <StatGroup
          heading={t("scanVectorizeStats.heading")}
          tiles={vectorizeTiles}
        />
      </div>
    </SettingsSection>
  );
}
