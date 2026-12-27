import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { StatGroup } from "@/components/stat-group";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/features/business/lib/format";
import { useMachineLabels } from "@/features/machines/api/use-machine-labels";
import { useMachinesOverview } from "@/features/machines/api/use-machines-overview";
import { FleetAlertList } from "@/features/machines/components/fleet-alert-list";
import { MACHINES_ROUTE_PATH, machinesPagePath } from "@/lib/constants/machines";
import {
  MOBILE_LIST_CLASS,
  MOBILE_LIST_ROW_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import type { MachinesOverviewSectionProps } from "@/lib/interfaces/machines";
import { appLocale } from "@/lib/format";
import { cn } from "@/lib/utils";
import { namesMatching } from "@magic-vault/shared";
import {
  IconCpu,
  IconPlayerPause,
  IconPlayerPlay,
  IconSearch,
} from "@tabler/icons-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function OverviewSection({ heading, rows }: MachinesOverviewSectionProps) {
  const headingId = useId();
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="font-heading text-base font-semibold">
        {heading}
      </h2>
      <div className={MOBILE_LIST_CLASS}>
        {rows.map((row) => {
          const content = (
            <>
              <IconCpu aria-hidden className="size-4 shrink-0 text-foreground/70" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{row.name}</span>
                <span className="block text-xs font-normal text-foreground/70">
                  {row.detail}
                </span>
              </span>
            </>
          );
          return row.to ? (
            <Link key={row.id} to={row.to} className={MOBILE_LIST_ROW_CLASS}>
              {content}
            </Link>
          ) : (
            <div key={row.id} className={cn(MOBILE_LIST_ROW_CLASS, "pointer-events-none")}>
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function MobileMachinesOverview() {
  const { t } = useTranslation("machines");
  const { entryStatus } = useMachineLabels();
  const { overview, devices, fleet, commandAll } = useMachinesOverview();
  const [query, setQuery] = useState("");

  const deviceDetails = (deviceGuid: string | null) => {
    const health = fleet.data?.devices.find((device) => device.guid === deviceGuid);
    if (!health) return null;
    return [
      t("overview.cardsSorted", {
        count: health.cardsSorted,
        formattedCount: health.cardsSorted.toLocaleString(appLocale()),
      }),
      health.lastSeenAt
        ? t("overview.lastSeen", { date: formatDateTime(health.lastSeenAt) })
        : null,
    ]
      .filter(Boolean)
      .join(", ");
  };
  const connectedRows = [
    ...namesMatching(overview.onlineEntries, query).map((entry) => ({
      id: entry.id,
      name: entry.name,
      detail: entryStatus(entry).label,
      to: machinesPagePath(entry.id),
    })),
    ...namesMatching(overview.otherConnectedDevices, query).map((device) => ({
      id: device.guid,
      name: device.name,
      detail: t("overview.connectedElsewhere"),
      to: null,
    })),
  ];
  const offlineRows = [
    ...namesMatching(overview.offlineEntries, query).map((entry) => ({
      id: entry.id,
      name: entry.name,
      detail: deviceDetails(entry.host?.sorterDeviceGuid ?? null) ?? t("hub.offlineHint"),
      to: machinesPagePath(entry.id),
    })),
    ...namesMatching(overview.offlineDevices, query).map((device) => ({
      id: device.guid,
      name: device.name,
      detail: deviceDetails(device.guid) ?? t("overview.notConnected"),
      to: null,
    })),
  ];
  const stats = [
    { key: "connected", tone: "cards" as const, value: overview.connectedCount },
    { key: "sorting", tone: overview.sortingCount > 0 ? ("activity" as const) : undefined, value: overview.sortingCount },
    { key: "attention", tone: overview.attentionCount > 0 ? ("attention" as const) : undefined, value: overview.attentionCount },
    { key: "offline", value: overview.offlineCount },
  ].map((stat) => ({ ...stat, label: t(`overview.stats.${stat.key}`) }));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MobilePageHeader title={t("overview.title")} backTo={MACHINES_ROUTE_PATH} />
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4",
          MOBILE_NAV_SCROLL_PADDING_CLASS,
        )}
      >
        {devices.isError && !devices.data ? (
          <LoadErrorCallout
            message={t("overview.loadFailed")}
            onRetry={() => void devices.refetch()}
          />
        ) : devices.isPending ? (
          <div role="status" aria-label={t("overview.loading")} className="flex flex-col gap-3">
            <Skeleton className="h-20 w-full rounded-card" />
            <Skeleton className="h-40 w-full rounded-card" />
          </div>
        ) : overview.totalCount === 0 ? (
          <EmptyState
            icon={IconCpu}
            title={t("overview.emptyTitle")}
            description={t("overview.emptyDescription")}
          />
        ) : (
          <>
            <StatGroup
              heading={t("overview.statsHeading")}
              tiles={stats}
              gridClassName="grid-cols-2"
            />
            {overview.onlineEntries.length > 1 && (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    variant="outline"
                    disabled={overview.pausableEntries.length === 0 || commandAll.isPending}
                    onClick={() =>
                      commandAll.mutate({ targets: overview.pausableEntries, command: "pause" })
                    }
                  >
                    <IconPlayerPause />
                    {t("overview.pauseAll")}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={overview.resumableEntries.length === 0 || commandAll.isPending}
                    onClick={() =>
                      commandAll.mutate({ targets: overview.resumableEntries, command: "resume" })
                    }
                  >
                    <IconPlayerPlay />
                    {t("overview.resumeAll")}
                  </Button>
                </div>
                {overview.attentionCount > 0 && (
                  <p className="text-xs text-foreground/70">{t("overview.resumeAllHint")}</p>
                )}
              </div>
            )}
            <div className="relative shrink-0">
              <IconSearch
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-foreground/70"
              />
              <Input
                type="search"
                aria-label={t("overview.searchPlaceholder")}
                placeholder={t("overview.searchPlaceholder")}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="pl-10"
              />
            </div>
            <OverviewSection
              heading={t("overview.connectedHeading", { count: connectedRows.length })}
              rows={connectedRows}
            />
            <OverviewSection
              heading={t("overview.offlineHeading", { count: offlineRows.length })}
              rows={offlineRows}
            />
            {query.trim() && connectedRows.length + offlineRows.length === 0 && (
              <EmptyState
                icon={IconSearch}
                title={t("overview.noResultsTitle")}
                description={t("overview.noResultsDescription")}
              />
            )}
          </>
        )}
        {fleet.isError && !fleet.data ? (
          <LoadErrorCallout
            message={t("overview.alertsLoadFailed")}
            onRetry={() => void fleet.refetch()}
          />
        ) : (
          fleet.data && (
            <FleetAlertList
              alerts={fleet.data.alerts.filter((alert) => alert.type !== "maintenance")}
            />
          )
        )}
      </div>
    </div>
  );
}
