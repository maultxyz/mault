import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { useCompactCount } from "@/hooks/use-compact-count";
import { activeScanningQueryOptions, scanMetricsQueryOptions, scanVectorizeStatsQueryOptions } from "@/features/admin/api/cards-stats";
import { useMobileStaffToolsEnabled } from "@/features/admin/api/use-mobile-staff-tools-enabled";
import { ADMIN_SCAN_SESSIONS_PATHNAME } from "@/lib/constants/admin-staff";
import { ADMIN_DEFAULT_ACTIVE_SCANNING_WINDOW_MINUTES } from "@/lib/constants/admin-cards";
import { SPACING } from "@/lib/constants/theme";

export function CardsStatsPanel() {
  const { t } = useTranslation();
  const activeScanning = useQuery(activeScanningQueryOptions);
  const scanMetrics = useQuery(scanMetricsQueryOptions);
  const vectorizeStats = useQuery(scanVectorizeStatsQueryOptions);
  const minutes = activeScanning.data?.windowMinutes ?? ADMIN_DEFAULT_ACTIVE_SCANNING_WINDOW_MINUTES;
  const placeholder = t("admin.cards.stats.unknownValue");
  const compactCount = useCompactCount();
  const hasStaffTools = useMobileStaffToolsEnabled();
  const formatCount = (value: number | null | undefined) =>
    value != null ? compactCount(value) : { value: placeholder, exactValue: placeholder };
  const formatPercent = (value: number | null | undefined) => {
    const label = value != null ? t("admin.cards.stats.percentValue", { percent: value }) : placeholder;
    return { value: label, exactValue: label };
  };

  const activeTiles = (["scanners", "sessions", "orgs", "connectedSorters", "recentScans"] as const).map((key) => ({
    key,
    label: t(`admin.cards.stats.active.${key}`, { minutes }),
    ...formatCount(activeScanning.data?.[key]),
  }));

  const metrics = scanMetrics.data;
  const allTimeTiles = [
    { key: "totalScanned", tone: "activity" as const, ...formatCount(metrics?.totalScanned) },
    { key: "matched", tone: "cards" as const, ...formatCount(metrics?.matched) },
    { key: "unidentified", tone: metrics?.unidentified ? ("attention" as const) : undefined, ...formatCount(metrics?.unidentified) },
    { key: "matchRate", tone: "cards" as const, ...formatPercent(metrics?.matchRate) },
    { key: "averageMatchPercent", tone: "cards" as const, ...formatPercent(metrics?.averageMatchPercent) },
    { key: "corrected", tone: "special" as const, ...formatCount(metrics?.corrected) },
    { key: "multipleMatches", tone: "special" as const, ...formatCount(metrics?.multipleMatches) },
  ];

  const vectorizeTotal = (vectorizeStats.data?.server ?? 0) + (vectorizeStats.data?.web ?? 0);
  const vectorizeTiles = (["server", "web"] as const).map((key) => {
    const count = vectorizeStats.data?.[key];
    return {
      key,
      label: t(`admin.cards.stats.vectorize.${key}`),
      ...formatCount(count),
      hint:
        count != null && vectorizeTotal > 0
          ? t("admin.cards.stats.vectorize.percentOfTotal", { percent: Math.round((count / vectorizeTotal) * 100) })
          : undefined,
    };
  });

  const hasError = activeScanning.isError || scanMetrics.isError || vectorizeStats.isError;

  return (
    <View style={{ gap: SPACING.md }}>
      <AppText size="xs" tone="secondary">
        {t("admin.cards.stats.description", { minutes })}
      </AppText>
      {hasError ? <Callout tone="destructive" title={t("admin.cards.stats.loadFailed")} /> : null}
      <StatGroup heading={t("admin.cards.stats.active.heading")}>
        {activeTiles.map((tile) => (
          <StatTile key={tile.key} tone="activity" label={tile.label} value={tile.value} exactValue={tile.exactValue} />
        ))}
      </StatGroup>
      {hasStaffTools ? (
        <ListGroup>
          <ListRow
            icon="scan"
            title={t("admin.scanSessions.title")}
            subtitle={t("admin.scanSessions.entrySubtitle")}
            onPress={() => router.push(ADMIN_SCAN_SESSIONS_PATHNAME)}
          />
        </ListGroup>
      ) : null}
      <StatGroup heading={t("admin.cards.stats.allTime.heading")}>
        {allTimeTiles.map((tile) => (
          <StatTile
            key={tile.key}
            tone={tile.tone}
            label={t(`admin.cards.stats.allTime.${tile.key}`)}
            value={tile.value}
            exactValue={tile.exactValue}
          />
        ))}
      </StatGroup>
      <StatGroup heading={t("admin.cards.stats.vectorize.heading")}>
        {vectorizeTiles.map((tile) => (
          <StatTile key={tile.key} tone="cards" label={tile.label} value={tile.value} exactValue={tile.exactValue} hint={tile.hint} />
        ))}
      </StatGroup>
    </View>
  );
}
