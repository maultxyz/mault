import type { StatGroupTile } from "@/lib/interfaces/stat-group";
import { usePiHostState } from "@/hooks/use-pi-host";
import { PageHeader } from "@/components/page-header";
import { StatGroup } from "@/components/stat-group";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { FleetHealthPanel } from "@/features/business/components/fleet-health-panel";
import { useSorterOverview } from "@/features/scanner/api/use-sorter-overview";
import { useSorterSelection } from "@/features/scanner/api/use-sorter-selection";
import { useIsSortersPageEnabled } from "@/features/scanner/api/use-sorters-page";
import { ConnectSorterMenuOptions } from "@/features/scanner/components/connect-sorter-menu-options";
import { StationOverviewGrid } from "@/features/scanner/components/station-overview-grid";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { IconAlertTriangle, IconCards, IconCheckbox, IconCpu, IconPlayerPause, IconPlayerPlay, IconPlugConnected, IconPlugConnectedX, IconPlus, IconSearch } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export default function SortersPage() {
  const { piSorter } = usePiHostState();
  const { t } = useTranslation("scanner");
  const [searchQuery, setSearchQuery] = useState("");
  const overview = useSorterOverview(searchQuery);
  const {
    selectedKeys,
    runningKeys,
    resumableKeys,
    pauseSorters,
    resumeSorters,
    isSelecting,
    setIsSelecting,
  } = useSorterSelection();
  const isSortersPageEnabled = useIsSortersPageEnabled();
  const {
    isLoading,
    connectedSorters,
    offlineDevices,
    sortingCount,
    attentionCount,
    totalCount,
    connectedLinkedPiCount,
    offlineLinkedPiCount,
  } = overview;
  const connectedKeys = connectedSorters.map((sorter) => sorter.selectionKey);
  const runningConnectedKeys = connectedKeys.filter((key) =>
    runningKeys.has(key),
  );
  const resumableConnectedKeys = connectedKeys.filter((key) =>
    resumableKeys.has(key),
  );

  const stats: StatGroupTile[] = [
    {
      key: "sorters",
      icon: IconCpu,
      tone: "cards",
      label: t("stations.overview.stats.sorters"),
      value: totalCount,
    },
    {
      key: "connected",
      icon: IconPlugConnected,
      tone: "cards",
      label: t("stations.overview.stats.connected"),
      value: connectedSorters.length + connectedLinkedPiCount,
    },
    {
      key: "sorting",
      icon: IconCards,
      tone: sortingCount > 0 ? "activity" : undefined,
      label: t("stations.overview.stats.sorting"),
      value: sortingCount,
    },
    {
      key: "attention",
      icon: IconAlertTriangle,
      tone: attentionCount > 0 ? "attention" : undefined,
      label: t("stations.overview.stats.attention"),
      value: attentionCount,
    },
    {
      key: "offline",
      icon: IconPlugConnectedX,
      label: t("stations.overview.stats.offline"),
      value: offlineDevices.length + offlineLinkedPiCount,
    },
  ];

  return (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-y-auto",
        MOBILE_NAV_SCROLL_PADDING_CLASS,
      )}
    >
      <PageHeader
        title={t("stations.overview.title")}
        description={t("stations.overview.description")}
        actions={
          <div className="flex gap-1.5">
            {isSortersPageEnabled && !isSelecting && totalCount > 0 && (
              <Button variant="outline" onClick={() => setIsSelecting(true)}>
                <IconCheckbox />
                {t("stations.overview.selectMode")}
              </Button>
            )}
            {connectedKeys.length > 1 && (
              <>
                <Button
                  variant="outline"
                  disabled={runningConnectedKeys.length === 0}
                  onClick={() => pauseSorters(runningConnectedKeys)}
                >
                  <IconPlayerPause />
                  {t("stations.overview.pauseAll")}
                </Button>
                <Button
                  variant="outline"
                  disabled={resumableConnectedKeys.length === 0}
                  onClick={() => resumeSorters(resumableConnectedKeys)}
                >
                  <IconPlayerPlay />
                  {t("stations.overview.resumeAll")}
                </Button>
              </>
            )}
            {!piSorter && <DropdownMenu>
              <DropdownMenuTrigger render={<Button />}>
                <IconPlus />
                {t("stations.connect")}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <ConnectSorterMenuOptions />
              </DropdownMenuContent>
            </DropdownMenu>}
          </div>
        }
      >
        {!isLoading && totalCount > 0 && (
          <div className="relative">
              <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 max-md:left-3 size-4 -translate-y-1/2 text-foreground/70" />
              <Input
                type="search"
                aria-label={t("stations.overview.searchPlaceholder")}
                placeholder={t("stations.overview.searchPlaceholder")}
                data-hotkey-search
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pl-8 max-md:pl-10"
              />
          </div>
        )}
      </PageHeader>

      <div
        className={cn(
          "mx-auto flex w-full max-w-6xl flex-col gap-5 md:gap-2 p-4 md:px-3 md:py-2",
          selectedKeys.size > 0 && "pb-24 md:pb-24",
        )}
      >
        {!isLoading && totalCount > 0 && (
          <StatGroup
            heading={t("stations.overview.stats.heading")}
            tiles={stats}
            live={sortingCount > 0}
            gridClassName="grid-cols-2 sm:grid-cols-5"
          />
        )}
        <StationOverviewGrid
          overview={overview}
          isSearching={!!searchQuery.trim()}
        />
        <FleetHealthPanel showsDevices={!isSortersPageEnabled} />
      </div>
    </div>
  );
}
