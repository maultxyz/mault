import { IconBadge } from "@/components/icon-badge";
import { DeleteDialog } from "@/components/delete-dialog";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SkeletonStatus } from "@/components/skeleton-status";
import { StatGroupSkeleton } from "@/components/stat-group-skeleton";
import { LibraryPageHeader } from "@/features/library/components/library-page-header";
import { LibraryValueModeSwitch } from "@/features/library/components/library-value-mode-switch";
import { useCollectionChanges } from "@/features/library/api/use-collection-changes";
import type { LibraryValueMode } from "@/lib/interfaces/library";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useCollections } from "@/features/collections/api/use-collections";
import { CollectionTile } from "@/features/collections/components/collection-tile";
import { CreateCollectionDialog } from "@/features/collections/components/create-collection-dialog";
import { EditCollectionDialog } from "@/features/collections/components/edit-collection-dialog";
import { EmptyCollectionDialog } from "@/features/collections/components/empty-collection-dialog";
import type { CollectionTarget } from "@/lib/interfaces/collections";
import { useOrg } from "@/features/companies/api/use-organization";
import { StatGroup } from "@/components/stat-group";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useCollectionLocks, useSessionViewersByGuid } from "@/lib/app-stream";
import { useQueryClient } from "@tanstack/react-query";
import {
  COLLECTION_SELECTION_ISLAND_BUTTON_CLASS,
  COLLECTION_SELECTION_ISLAND_CLASS,
  COLLECTIONS_GRID_CLASS,
  COLLECTIONS_SKELETON_COUNT,
} from "@/lib/constants/collections";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import {
  IconAlbum,
  IconEraser,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { LIBRARY_VALUE_MODE_STORAGE_KEY } from "@/lib/constants/cards";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { Collection } from "@magic-vault/shared";

export default function CollectionsPage() {
  const { t } = useTranslation("collections");
  const {
    collections,
    activeCollection,
    isActivating,
    isMutating,
    activateCollection,
    deleteCollection,
    emptyCollection,
  } = useCollections();
  const { activeOrg } = useOrg();
  const { isLoading, isError, refetch } = useQuery({
    ...collectionsQueryOptions,
    enabled: !!activeOrg,
  });
  const showsLoadError = isError && collections.length === 0;

  const { locks, currentUserId } = useCollectionLocks();
  const viewersByGuid = useSessionViewersByGuid();

  const [searchQuery, setSearchQuery] = useState("");
  const [valueMode, setStoredValueMode] = useState<LibraryValueMode>(() => {
    try {
      return localStorage.getItem(LIBRARY_VALUE_MODE_STORAGE_KEY) === "change"
        ? "change"
        : "value";
    } catch {
      return "value";
    }
  });
  const setValueMode = (mode: LibraryValueMode) => {
    setStoredValueMode(mode);
    try {
      localStorage.setItem(LIBRARY_VALUE_MODE_STORAGE_KEY, mode);
    } catch {
      return;
    }
  };
  const changeOf = useCollectionChanges(valueMode === "change");
  const filteredCollections = collections.filter((collection) =>
    collection.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  const sortRank = (guid: string) => {
    if (guid === activeCollection?.guid) return 0;
    if (locks[guid]?.userId === currentUserId) return 1;
    if (locks[guid]) return 2;
    return 3;
  };
  const sortedCollections = [...filteredCollections].sort(
    (a, b) => sortRank(a.guid) - sortRank(b.guid),
  );
  const queryClient = useQueryClient();
  const [emptyChoice, setEmptyChoice] = useState<{
    targets: CollectionTarget[];
    bulk: boolean;
  } | null>(null);
  const [selectedGuids, setSelectedGuids] = useState<Set<string>>(new Set());
  const [lastToggledGuid, setLastToggledGuid] = useState<string | null>(null);
  const [bulkAction, setBulkAction] = useState<"empty" | "delete" | null>(null);
  const [isBulkRunning, setIsBulkRunning] = useState(false);
  useHotkeys({
    clearSelection:
      selectedGuids.size > 0 ? () => setSelectedGuids(new Set()) : undefined,
  });
  const liveSelectedGuids = collections
    .filter((c) => selectedGuids.has(c.guid))
    .map((c) => c.guid);
  const allVisibleSelected =
    sortedCollections.length > 0 &&
    sortedCollections.every((c) => selectedGuids.has(c.guid));

  const toggleSelect = (guid: string, shiftKey: boolean) => {
    const order = sortedCollections.map((c) => c.guid);
    const anchor = lastToggledGuid ? order.indexOf(lastToggledGuid) : -1;
    const target = order.indexOf(guid);
    setSelectedGuids((previous) => {
      const next = new Set(previous);
      if (shiftKey && anchor >= 0 && target >= 0) {
        const [from, to] =
          anchor < target ? [anchor, target] : [target, anchor];
        for (const g of order.slice(from, to + 1)) next.add(g);
      } else if (next.has(guid)) {
        next.delete(guid);
      } else {
        next.add(guid);
      }
      return next;
    });
    setLastToggledGuid(guid);
  };

  const runBulkAction = async () => {
    const action = bulkAction;
    const guids = liveSelectedGuids;
    setBulkAction(null);
    if (!action || guids.length === 0) return;
    setIsBulkRunning(true);
    const total = guids.length;
    const progressToastId = toast.loading(
      t(`selection.progress.${action}`, { current: 1, total }),
    );
    let failedCount = 0;
    for (const [index, guid] of guids.entries()) {
      toast.loading(t(`selection.progress.${action}`, { current: index + 1, total }), {
        id: progressToastId,
      });
      const succeeded =
        action === "delete"
          ? await deleteCollection(guid)
          : await emptyCollection(guid);
      if (!succeeded) failedCount += 1;
    }
    if (failedCount === 0) {
      toast.success(t(`selection.progress.${action}Done`, { count: total }), {
        id: progressToastId,
      });
    } else {
      toast.dismiss(progressToastId);
      toast.error(
        t(`selection.progress.${action}Failed`, { count: failedCount, total }),
      );
    }
    setIsBulkRunning(false);
    setSelectedGuids(new Set());
    void queryClient.invalidateQueries({
      queryKey: collectionsQueryOptions.queryKey,
    });
  };

  const liveCount = collections.filter((c) => !!locks[c.guid]).length;
  const stats = [
    {
      key: "collections",
      label: t("page.stats.collections"),
      value: collections.length,
    },
    {
      key: "live",
      label: t("page.stats.live"),
      value: liveCount,
    },
    {
      key: "cards",
      label: t("page.stats.cards"),
      value: collections.reduce((sum, c) => sum + c.cardCount, 0),
    },
    {
      key: "games",
      label: t("page.stats.games"),
      value: new Set(collections.flatMap((c) => (c.game ? [c.game.guid] : [])))
        .size,
    },
  ];

  const [editTarget, setEditTarget] = useState<Collection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    guid: string;
    name: string;
  } | null>(null);
  const [emptyTarget, setEmptyTarget] = useState<{
    guid: string;
    name: string;
  } | null>(null);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    await deleteCollection(deleteTarget.guid);
    setDeleteTarget(null);
  }, [deleteTarget, deleteCollection]);

  const handleDeleteOpenChange = useCallback((open: boolean) => {
    if (!open) setDeleteTarget(null);
  }, []);

  const handleEmpty = useCallback(async () => {
    if (!emptyTarget) return;
    await emptyCollection(emptyTarget.guid);
    setEmptyTarget(null);
  }, [emptyTarget, emptyCollection]);

  const handleEmptyOpenChange = useCallback((open: boolean) => {
    if (!open) setEmptyTarget(null);
  }, []);

  return (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-y-auto",
        MOBILE_NAV_SCROLL_PADDING_CLASS,
      )}
    >
      <LibraryPageHeader
        view="collections"
        description={t("page.subtitle")}
        actions={
          <CreateCollectionDialog
            trigger={({ disabled }) => (
              <Button disabled={disabled} data-tour="create-collection">
                <IconPlus />
                {t("newCollection")}
              </Button>
            )}
          />
        }
      />

      <div
        className={cn(
          "flex w-full flex-col gap-5 md:gap-2 p-4 md:px-3 md:py-2",
          liveSelectedGuids.length > 0 && "pb-24 md:pb-24",
        )}
      >
        {!isLoading && collections.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-48 flex-1">
              <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-foreground/70" />
              <Input
                type="search"
                aria-label={t("page.searchPlaceholder")}
                placeholder={t("page.searchPlaceholder")}
                data-hotkey-search
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
            <LibraryValueModeSwitch value={valueMode} onChange={setValueMode} />
          </div>
        )}
        {isLoading && (
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-11 min-w-48 flex-1 rounded-lg md:h-7" />
            <Skeleton className="h-11 w-36 rounded-lg md:h-7" />
          </div>
        )}
        {!isLoading && collections.length > 0 && (
          <StatGroup
            heading={t("page.stats.heading")}
            tiles={stats}
            live={liveCount > 0}
            gridClassName="grid-cols-2 sm:grid-cols-4"
          />
        )}

        {isLoading && (
          <StatGroupSkeleton tiles={4} gridClassName="grid-cols-2 sm:grid-cols-4" />
        )}

        {isLoading && (
          <SkeletonStatus className={COLLECTIONS_GRID_CLASS}>
            {Array.from({ length: COLLECTIONS_SKELETON_COUNT }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-card border border-border bg-card">
                <Skeleton className="h-32 rounded-none" />
                <div className="flex flex-col gap-0.5 border-t px-3 py-2">
                  <div className="flex h-5 items-center">
                    <Skeleton className="h-3.5 w-32" />
                  </div>
                  <div className="flex h-5 items-center justify-between">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-3.5 w-14" />
                  </div>
                </div>
              </div>
            ))}
          </SkeletonStatus>
        )}

        {showsLoadError && (
          <LoadErrorCallout
            message={t("page.loadFailed")}
            onRetry={() => void refetch()}
          />
        )}

        {!isLoading && !showsLoadError && collections.length === 0 && (
          <EmptyState
            icon={IconAlbum}
            title={t("noCollectionsYet")}
            description={t("page.emptyDescription")}
          />
        )}

        {!isLoading &&
          collections.length > 0 &&
          filteredCollections.length === 0 && (
            <EmptyState
              icon={IconAlbum}
              title={t("noMatchingCollections")}
              description={t("page.noSearchResultsDescription")}
            />
          )}

        {sortedCollections.length > 0 && (
          <div className={COLLECTIONS_GRID_CLASS}>
            {sortedCollections.map((collection) => {
              const target = { guid: collection.guid, name: collection.name };
              const scannerLock = locks[collection.guid];
              return (
                <CollectionTile
                  key={collection.guid}
                  collection={collection}
                  isActive={collection.guid === activeCollection?.guid}
                  scannerLock={scannerLock}
                  isOwnSession={
                    !!scannerLock && scannerLock.userId === currentUserId
                  }
                  isSelected={selectedGuids.has(collection.guid)}
                  onToggleSelect={(shiftKey) =>
                    toggleSelect(collection.guid, shiftKey)
                  }
                  watchers={(viewersByGuid[collection.guid] ?? []).filter(
                    (v) =>
                      v.userId !== scannerLock?.userId &&
                      v.userId !== currentUserId,
                  )}
                  isActivating={isActivating}
                  isMutating={isMutating}
                  onActivate={() => activateCollection(collection.guid)}
                  valueMode={valueMode}
                  change={valueMode === "change" ? changeOf(collection.guid) : null}
                  onEdit={() => setEditTarget(collection)}
                  onEmpty={() =>
                    setEmptyChoice({ targets: [target], bulk: false })
                  }
                  onDelete={() => setDeleteTarget(target)}
                />
              );
            })}
            {!searchQuery.trim() && (
              <CreateCollectionDialog
                trigger={({ disabled }) => (
                  <button
                    type="button"
                    disabled={disabled}
                    className="flex min-h-56 flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-border text-sm text-foreground/70 transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-foreground disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
                  >
                    <IconBadge size="xl">
                      <IconPlus className="size-5" />
                    </IconBadge>
                    {t("newCollection")}
                  </button>
                )}
              />
            )}
          </div>
        )}
        {liveSelectedGuids.length > 0 &&
          createPortal(
            <div role="status" className={COLLECTION_SELECTION_ISLAND_CLASS}>
              <span className="font-medium">
                {t("selection.selected", { count: liveSelectedGuids.length })}
              </span>
              <div className="flex gap-1.5">
                <Button
                  variant="ghost"
                  className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
                  onClick={() =>
                    setSelectedGuids(
                      allVisibleSelected
                        ? new Set()
                        : new Set([
                            ...selectedGuids,
                            ...sortedCollections.map((c) => c.guid),
                          ]),
                    )
                  }
                >
                  {allVisibleSelected
                    ? t("selection.deselectAll")
                    : t("selection.selectAll")}
                </Button>
                <Button
                  variant="ghost"
                  className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
                  onClick={() => setSelectedGuids(new Set())}
                >
                  {t("selection.clear")}
                </Button>
                <Button
                  variant="ghost"
                  className={COLLECTION_SELECTION_ISLAND_BUTTON_CLASS}
                  disabled={isMutating || isBulkRunning}
                  onClick={() =>
                    setEmptyChoice({
                      targets: collections
                        .filter((c) => selectedGuids.has(c.guid))
                        .map((c) => ({ guid: c.guid, name: c.name })),
                      bulk: true,
                    })
                  }
                >
                  <IconEraser />
                  {t("selection.empty")}
                </Button>
                <Button
                  variant="destructive"
                  disabled={isMutating || isBulkRunning}
                  onClick={() => setBulkAction("delete")}
                >
                  <IconTrash />
                  {t("selection.delete")}
                </Button>
              </div>
            </div>,
            document.body,
          )}
        <DeleteDialog
          open={bulkAction !== null}
          onOpenChange={(open) => {
            if (!open) setBulkAction(null);
          }}
          title={
            bulkAction === "empty"
              ? t("selection.emptyTitle", { count: liveSelectedGuids.length })
              : t("selection.deleteTitle", { count: liveSelectedGuids.length })
          }
          description={
            bulkAction === "empty"
              ? t("selection.emptyDescription")
              : t("selection.deleteDescription")
          }
          confirm={{ type: "keyword" }}
          confirmLabel={
            bulkAction === "empty" ? t("emptyDialog.confirmLabel") : undefined
          }
          onConfirm={() => void runBulkAction()}
        />
        <EmptyCollectionDialog
          targets={emptyChoice?.targets ?? []}
          onOpenChange={(open) => {
            if (!open) setEmptyChoice(null);
          }}
          onChooseDelete={() => {
            const choice = emptyChoice;
            setEmptyChoice(null);
            if (!choice) return;
            if (choice.bulk) setBulkAction("empty");
            else setEmptyTarget(choice.targets[0]);
          }}
        />
        <EditCollectionDialog
          collection={editTarget}
          onClose={() => setEditTarget(null)}
        />
        <DeleteDialog
          open={!!deleteTarget}
          onOpenChange={handleDeleteOpenChange}
          title={t("deleteCollection")}
          description={t("deleteDialog.description", {
            name: deleteTarget?.name ?? "",
          })}
          confirm={{ type: "name", name: deleteTarget?.name ?? "" }}
          onConfirm={handleDelete}
        />
        <DeleteDialog
          open={!!emptyTarget}
          onOpenChange={handleEmptyOpenChange}
          title={t("emptyCollection")}
          description={t("emptyDialog.description", {
            name: emptyTarget?.name ?? "",
          })}
          confirm={{ type: "name", name: emptyTarget?.name ?? "" }}
          confirmLabel={t("emptyDialog.confirmLabel")}
          onConfirm={handleEmpty}
        />
      </div>
    </div>
  );
}
