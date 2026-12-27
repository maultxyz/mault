import { usePiHostState } from "@/hooks/use-pi-host";

import { IconBadge } from "@/components/icon-badge";
import { DeleteDialog } from "@/components/delete-dialog";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeleteDevices } from "@/features/calibration/api/use-delete-device";
import { useSorterSelection } from "@/features/scanner/api/use-sorter-selection";
import { useStations } from "@/features/scanner/api/use-stations";
import { ConnectSorterMenuOptions } from "@/features/scanner/components/connect-sorter-menu-options";
import { OfflineDeviceTile } from "@/features/scanner/components/offline-device-tile";
import { OfflineSorterList } from "@/features/scanner/components/offline-sorter-list";
import { useIsSortersPageEnabled } from "@/features/scanner/api/use-sorters-page";
import { RaspberryPiHubCard } from "@/features/raspberry-pis/components/raspberry-pi-hub-card";
import { useHotkeys } from "@/hooks/use-hotkeys";
import {
  COLLECTION_SELECTION_ISLAND_BUTTON_CLASS,
  COLLECTION_SELECTION_ISLAND_CLASS,
  COLLECTIONS_SKELETON_COUNT,
} from "@/lib/constants/collections";
import { CARD_GRID_SELECTION_GROUP_CLASS } from "@/lib/constants/card-grid";
import { cn } from "@/lib/utils";
import { SORTER_TILE_PRIORITY, SORTERS_GRID_CLASS } from "@/lib/constants/scanner";
import { RASPBERRY_PI_HUB_TILE_STATUS } from "@/lib/constants/raspberry-pis";
import { raspberryPiHubStatus } from "@magic-vault/shared";
import type { StationOverviewGridProps } from "@/lib/interfaces/stations";
import {
  IconDevices,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

export function StationOverviewGrid({
  overview,
  isSearching,
}: StationOverviewGridProps) {
  const { piSorter } = usePiHostState();
  const { t } = useTranslation("scanner");
  const { attachOverview, getOverviewTileElement, stationIdsNeedingAttention } = useStations();
  const isSortersPageEnabled = useIsSortersPageEnabled();
  const {
    selectedKeys,
    runningKeys,
    resumableKeys,
    setSelected,
    clearSelected,
    isSelecting,
    setIsSelecting,
    pauseSorters,
    resumeSorters,
  } = useSorterSelection();
  const deleteDevices = useDeleteDevices();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const {
    isLoading,
    connectedSorters,
    offlineDevices,
    matchingConnectedSorters,
    matchingOfflineDevices,
    matchingLinkedPis,
    totalCount,
  } = overview;

  const allKeys = [
    ...connectedSorters.map((sorter) => sorter.selectionKey),
    ...offlineDevices.map((device) => device.guid),
  ];
  const visibleKeys = [
    ...matchingConnectedSorters.map((sorter) => sorter.selectionKey),
    ...matchingOfflineDevices.map((device) => device.guid),
  ];
  const selected = allKeys.filter((key) => selectedKeys.has(key));
  const allVisibleSelected =
    visibleKeys.length > 0 && visibleKeys.every((key) => selectedKeys.has(key));
  const selectedRunning = selected.filter((key) => runningKeys.has(key));
  const selectedResumable = selected.filter((key) => resumableKeys.has(key));
  const selectedOffline = offlineDevices.filter((device) =>
    selectedKeys.has(device.guid),
  );

  const stopSelecting = () => {
    clearSelected();
    setIsSelecting(false);
  };
  const showsSelectionIsland = isSortersPageEnabled ? isSelecting : selected.length > 0;
  const liveTiles = [
    ...matchingConnectedSorters.map((sorter) => ({
      key: sorter.station.id,
      station: sorter.station,
      entry: null,
      priority: stationIdsNeedingAttention.includes(sorter.station.id)
        ? SORTER_TILE_PRIORITY.attention
        : runningKeys.has(sorter.selectionKey)
          ? SORTER_TILE_PRIORITY.sorting
          : resumableKeys.has(sorter.selectionKey)
            ? SORTER_TILE_PRIORITY.paused
            : SORTER_TILE_PRIORITY.ready,
    })),
    ...matchingLinkedPis
      .filter((entry) => !isSortersPageEnabled || entry.host.connected)
      .map((entry) => ({
        key: entry.host.guid,
        station: null,
        entry,
        priority: SORTER_TILE_PRIORITY[RASPBERRY_PI_HUB_TILE_STATUS[raspberryPiHubStatus(entry.host, entry.machine)]],
      })),
  ];
  const orderedLiveTiles = isSortersPageEnabled
    ? liveTiles
        .map((tile, index) => ({ tile, index }))
        .sort((a, b) => a.tile.priority - b.tile.priority || a.index - b.index)
        .map(({ tile }) => tile)
    : liveTiles;

  useLayoutEffect(() => attachOverview(), [attachOverview]);
  useEffect(() => () => {
    clearSelected();
    setIsSelecting(false);
  }, [clearSelected, setIsSelecting]);
  useHotkeys({
    clearSelection: showsSelectionIsland ? stopSelecting : undefined,
  });

  if (isLoading) {
    return (
      <SkeletonStatus className={SORTERS_GRID_CLASS}>
        {Array.from({ length: COLLECTIONS_SKELETON_COUNT }).map((_, i) => (
          <div key={i} className="flex flex-col overflow-hidden rounded-card border border-border bg-card">
            <Skeleton className="aspect-[2.5/3.5] rounded-none" />
            <div className="flex items-center gap-3 border-t p-3">
              <Skeleton className="aspect-[2.5/3.5] w-8 shrink-0 rounded-sm" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-32 max-w-full rounded-sm" />
                <Skeleton className="h-3 w-20 rounded-sm" />
              </div>
            </div>
          </div>
        ))}
      </SkeletonStatus>
    );
  }

  if (totalCount === 0) {
    return (
      <EmptyState
        icon={IconDevices}
        title={t("stations.overview.emptyTitle")}
        description={t("stations.overview.emptyDescription")}
      />
    );
  }

  if (visibleKeys.length === 0 && matchingLinkedPis.length === 0) {
    return (
      <EmptyState
        icon={IconDevices}
        title={t("stations.overview.noSearchResultsTitle")}
        description={t("stations.overview.noSearchResultsDescription")}
      />
    );
  }

  return (
    <>
      <div className={cn(SORTERS_GRID_CLASS, CARD_GRID_SELECTION_GROUP_CLASS)}>
        {orderedLiveTiles.map((tile) =>
          tile.station ? (
            <div
              key={tile.key}
              className="flex flex-col"
              ref={(node) => {
                const el = getOverviewTileElement(tile.key);
                if (node && el.parentNode !== node) node.appendChild(el);
              }}
            />
          ) : tile.entry ? (
            <RaspberryPiHubCard key={tile.key} entry={tile.entry} />
          ) : null,
        )}
        {!isSortersPageEnabled &&
          matchingOfflineDevices.map((device) => (
            <OfflineDeviceTile key={device.guid} device={device} />
          ))}
        {!isSearching && !piSorter && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="flex min-h-56 flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-border text-sm text-foreground/70 transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-foreground aria-expanded:border-primary/50 aria-expanded:bg-primary/5 motion-reduce:transition-none"
                />
              }
            >
              <IconBadge size="xl">
                <IconPlus className="size-5" />
              </IconBadge>
              {t("stations.connect")}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center">
              <ConnectSorterMenuOptions />
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {isSortersPageEnabled && (
        <OfflineSorterList
          devices={matchingOfflineDevices}
          linkedPis={matchingLinkedPis.filter((entry) => !entry.host.connected)}
        />
      )}
      {showsSelectionIsland &&
        createPortal(
          <div role="status" className={COLLECTION_SELECTION_ISLAND_CLASS}>
            <span className="font-medium">
              {t("stations.overview.selected", { count: selected.length })}
            </span>
            <div className="flex gap-1.5">
              <Button
                variant="ghost"
                className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
                onClick={() =>
                  setSelected(
                    allVisibleSelected
                      ? selected.filter((key) => !visibleKeys.includes(key))
                      : [...new Set([...selected, ...visibleKeys])],
                  )
                }
              >
                {allVisibleSelected
                  ? t("stations.overview.deselectAll")
                  : t("stations.overview.selectAll")}
              </Button>
              <Button
                variant="ghost"
                className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
                onClick={isSortersPageEnabled ? stopSelecting : clearSelected}
              >
                {isSortersPageEnabled ? t("stations.overview.doneSelecting") : t("stations.overview.clearSelection")}
              </Button>
              <Button
                variant="ghost"
                className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
                disabled={selectedRunning.length === 0}
                onClick={() => pauseSorters(selectedRunning)}
              >
                <IconPlayerPause />
                {t("stations.overview.pauseSelected", {
                  count: selectedRunning.length,
                })}
              </Button>
              <Button
                variant="ghost"
                className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
                disabled={selectedResumable.length === 0}
                onClick={() => resumeSorters(selectedResumable)}
              >
                <IconPlayerPlay />
                {t("stations.overview.resumeSelected", {
                  count: selectedResumable.length,
                })}
              </Button>
              <Button
                variant="destructive"
                disabled={
                  selectedOffline.length === 0 || deleteDevices.isPending
                }
                title={
                  selectedOffline.length < selected.length
                    ? t("stations.overview.deleteSkipsConnected")
                    : undefined
                }
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <IconTrash />
                {t("stations.overview.deleteSelected", {
                  count: selectedOffline.length,
                })}
              </Button>
            </div>
          </div>,
          document.body,
        )}
      <DeleteDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={t("stations.overview.bulkDeleteConfirm.title", {
          count: selectedOffline.length,
        })}
        description={t("stations.overview.deleteConfirm.description")}
        confirm={{ type: "keyword" }}
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          deleteDevices.mutate(selectedOffline);
          setSelected(
            selected.filter(
              (key) => !selectedOffline.some((device) => device.guid === key),
            ),
          );
        }}
      />
    </>
  );
}
