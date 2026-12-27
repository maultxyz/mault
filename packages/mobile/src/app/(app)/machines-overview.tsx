import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { namesMatching } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { SectionHeader } from "@/components/ui/section-header";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { useMachineLabels } from "@/features/machines/api/use-machine-labels";
import { useMachinesOverview } from "@/features/machines/api/use-machines-overview";
import { FleetAlertList } from "@/features/machines/components/fleet-alert-list";
import { MACHINES_STAT_TILE_WIDTH } from "@/lib/constants/machines";
import { SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";

export default function MachinesOverviewScreen() {
  const { t, i18n } = useTranslation();
  const { entryStatusLabel } = useMachineLabels();
  const { overview, devices, fleet, hasFleetHealth, connectedDeviceGuid, commandAll } = useMachinesOverview();
  const [query, setQuery] = useState("");
  const onlineEntries = namesMatching(overview.onlineEntries, query);
  const offlineEntries = namesMatching(overview.offlineEntries, query);
  const otherConnectedDevices = namesMatching(overview.otherConnectedDevices, query);
  const offlineDevices = namesMatching(overview.offlineDevices, query);
  const connectedCount = onlineEntries.length + otherConnectedDevices.length;
  const offlineCount = offlineEntries.length + offlineDevices.length;
  const stats = [
    { key: "connected", tone: "cards" as const, value: overview.connectedCount },
    { key: "sorting", tone: overview.sortingCount > 0 ? ("activity" as const) : undefined, value: overview.sortingCount },
    { key: "attention", tone: overview.attentionCount > 0 ? ("attention" as const) : undefined, value: overview.attentionCount },
    { key: "offline", tone: undefined, value: overview.offlineCount },
  ];

  const deviceDetails = (deviceGuid: string | null) => {
    const health = fleet.data?.devices.find((device) => device.guid === deviceGuid);
    if (!health) return null;
    return [
      t("machines.overview.cardsSorted", { count: health.cardsSorted, formattedCount: health.cardsSorted.toLocaleString(i18n.language) }),
      health.lastSeenAt ? t("machines.overview.lastSeen", { date: formatDateTime(health.lastSeenAt, i18n.language) }) : null,
    ]
      .filter(Boolean)
      .join(", ");
  };
  const openEntry = (machine: string) => router.push({ pathname: "/machines", params: { machine } });

  return (
    <Screen
      onRefresh={() => Promise.all([devices.refetch(), hasFleetHealth ? fleet.refetch() : null])}
      header={<PageHeader title={t("machines.overview.title")} onBack={() => router.back()} />}
    >
      {devices.isError && !devices.data ? (
        <QueryErrorState
          title={t("machines.overview.loadFailed")}
          error={devices.error}
          onRetry={() => void devices.refetch()}
          isRetrying={devices.isRefetching}
        />
      ) : devices.isPending ? (
        <ListSkeleton leading="icon" hasSubtitle />
      ) : overview.totalCount === 0 ? (
        <EmptyState
          icon="sorter"
          title={t("machines.overview.emptyTitle")}
          description={t("machines.overview.emptyDescription")}
          action={<Button variant="secondary" label={t("scan.openSorter")} onPress={() => router.push("/sorter")} />}
        />
      ) : (
        <>
          <StatGroup>
            {stats.map((stat) => (
              <View key={stat.key} style={{ width: MACHINES_STAT_TILE_WIDTH, paddingHorizontal: SPACING.xs }}>
                <StatTile tone={stat.tone} label={t(`machines.overview.stats.${stat.key}`)} value={String(stat.value)} />
              </View>
            ))}
          </StatGroup>
          {overview.onlineEntries.length > 1 ? (
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              <Button
                style={{ flex: 1 }}
                variant="secondary"
                icon="pause"
                label={t("machines.overview.pauseAll")}
                disabled={overview.pausableEntries.length === 0 || commandAll.isPending}
                onPress={() => commandAll.mutate({ targets: overview.pausableEntries, command: "pause" })}
              />
              <Button
                style={{ flex: 1 }}
                variant="secondary"
                icon="play"
                label={t("machines.overview.resumeAll")}
                disabled={overview.resumableEntries.length === 0 || commandAll.isPending}
                onPress={() => commandAll.mutate({ targets: overview.resumableEntries, command: "resume" })}
              />
            </View>
          ) : null}
          {overview.attentionCount > 0 && overview.onlineEntries.length > 1 ? (
            <AppText size="xs" tone="secondary">
              {t("machines.overview.resumeAllHint")}
            </AppText>
          ) : null}
          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("machines.overview.searchPlaceholder")}
            accessibilityLabel={t("machines.overview.searchPlaceholder")}
          />
          {connectedCount > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader title={t("machines.overview.connectedHeading", { count: connectedCount })} />
              <ListGroup>
                {onlineEntries.map((entry) => (
                  <ListRow
                    key={entry.id}
                    icon="sorter"
                    title={entry.name}
                    subtitle={entryStatusLabel(entry)}
                    onPress={() => openEntry(entry.id)}
                  />
                ))}
                {otherConnectedDevices.map((device) => (
                  <ListRow
                    key={device.guid}
                    icon="sorter"
                    title={device.name}
                    subtitle={t(
                      device.guid === connectedDeviceGuid
                        ? "machines.overview.connectedToThisPhone"
                        : "machines.overview.connectedElsewhere",
                    )}
                    onPress={device.guid === connectedDeviceGuid ? () => router.push("/sorter") : undefined}
                  />
                ))}
              </ListGroup>
            </View>
          ) : null}
          {offlineCount > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader title={t("machines.overview.offlineHeading", { count: offlineCount })} />
              <ListGroup>
                {offlineEntries.map((entry) => (
                  <ListRow
                    key={entry.id}
                    icon="sorter"
                    title={entry.name}
                    subtitle={deviceDetails(entry.host?.sorterDeviceGuid ?? null) ?? t("machines.hub.offlineHint")}
                    subtitleNumberOfLines={2}
                    onPress={() => openEntry(entry.id)}
                  />
                ))}
                {offlineDevices.map((device) => (
                  <ListRow
                    key={device.guid}
                    icon="sorter"
                    title={device.name}
                    subtitle={deviceDetails(device.guid) ?? t("machines.overview.notConnected")}
                    subtitleNumberOfLines={2}
                  />
                ))}
              </ListGroup>
            </View>
          ) : null}
          {query.trim() && connectedCount + offlineCount === 0 ? (
            <EmptyState
              icon="search"
              title={t("machines.overview.noResultsTitle")}
              description={t("machines.overview.noResultsDescription")}
            />
          ) : null}
        </>
      )}
      {hasFleetHealth && fleet.isError && !fleet.data ? (
        <QueryErrorState
          title={t("machines.overview.alertsLoadFailed")}
          error={fleet.error}
          onRetry={() => void fleet.refetch()}
          isRetrying={fleet.isRefetching}
        />
      ) : fleet.data ? (
        <FleetAlertList alerts={fleet.data.alerts.filter((alert) => alert.type !== "maintenance")} />
      ) : null}
    </Screen>
  );
}
