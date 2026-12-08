import { CompactPrice } from "@/components/compact-value";
import { DeferredSearchInput } from "@/components/deferred-search-input";
import { DeleteDialog } from "@/components/delete-dialog";
import { getInitials } from "@magic-vault/shared";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { MobileIconBadge } from "@/components/mobile-icon-badge";
import { MobileSortMenu } from "@/components/mobile-sort-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { CreateCollectionDialog } from "@/features/collections/components/create-collection-dialog";
import { orgOverviewQueryOptions } from "@/features/collections/api/org-overview";
import { useCollectionBulkActions } from "@/features/collections/api/use-collection-bulk-actions";
import { useCollections } from "@/features/collections/api/use-collections";
import { CollectionSelectionIsland } from "@/features/collections/components/collection-selection-island";
import { EmptyCollectionDialog } from "@/features/collections/components/empty-collection-dialog";
import { useOrg } from "@/features/companies/api/use-organization";
import { useCollectionLocks } from "@/lib/app-stream";
import { useCollectionChanges } from "@/features/library/api/use-collection-changes";
import { CollectionChangeTrend } from "@/features/library/components/collection-change-trend";
import { LibraryPreviewFan } from "@/features/library/components/library-preview-fan";
import { LibrarySummary } from "@/features/library/components/library-summary";
import { LibraryValueModeSwitch } from "@/features/library/components/library-value-mode-switch";
import { ValueChangeText } from "@/features/library/components/value-change-text";
import { usePersistedState } from "@/hooks/use-persisted-state";
import type { LibraryCollectionSort, LibraryValueMode } from "@/lib/interfaces/library";
import type { CollectionBulkAction } from "@/lib/interfaces/collections";
import { collectionViewPath, MOBILE_HOME_SEARCH_MIN_COLLECTIONS } from "@/lib/constants/collections";
import { LIBRARY_VALUE_MODE_STORAGE_KEY } from "@/lib/constants/cards";
import {
  LIBRARY_COLLECTION_SKELETON_ROWS,
  LIBRARY_COLLECTION_SORT_STORAGE_KEY,
  LIBRARY_COLLECTION_SORTS,
} from "@/lib/constants/library";
import { MOBILE_LIST_CLASS, MOBILE_LIST_ROW_CLASS, MOBILE_PILL_BUTTON_SM_CLASS } from "@/lib/constants/nav";
import { relativeTimeLabel } from "@/lib/relative-time-label";
import { cn } from "@/lib/utils";
import type { Collection } from "@magic-vault/shared";
import { IconAlbum, IconCheck, IconPlus, IconScan } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function parseCollectionSort(stored: string | null): LibraryCollectionSort {
  return LIBRARY_COLLECTION_SORTS.find((sort) => sort === stored) ?? "recent";
}

function parseValueMode(stored: string | null): LibraryValueMode {
  return stored === "change" ? "change" : "value";
}

export function LibraryCollectionList() {
  const { t, i18n } = useTranslation("home");
  const { t: tCollections } = useTranslation("collections");
  const { t: tScanner } = useTranslation("scanner");
  const { activeOrg } = useOrg();
  const {
    data: collections,
    isLoading,
    isError,
    refetch,
  } = useQuery({ ...collectionsQueryOptions, enabled: !!activeOrg });
  const { data: overview } = useQuery(orgOverviewQueryOptions(activeOrg?.id));
  const { activeCollection, isMutating } = useCollections();
  const { locks, currentUserId } = useCollectionLocks();
  const [searchQuery, setSearchQuery] = useState("");
  const [valueMode, setValueMode] = usePersistedState(LIBRARY_VALUE_MODE_STORAGE_KEY, parseValueMode);
  const [collectionSort, setCollectionSort] = usePersistedState(
    LIBRARY_COLLECTION_SORT_STORAGE_KEY,
    parseCollectionSort,
  );
  const changeOf = useCollectionChanges();
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedGuids, setSelectedGuids] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<CollectionBulkAction | null>(null);
  const [emptyChoiceOpen, setEmptyChoiceOpen] = useState(false);
  const { runBulkAction, isBulkRunning } = useCollectionBulkActions();
  const query = searchQuery.trim().toLowerCase();
  const collectionValues = overview?.collectionValues;

  const sorted = [...(collections ?? [])].sort((a, b) => {
    if (collectionSort === "name") return a.name.localeCompare(b.name);
    if (collectionSort === "cards") return b.cardCount - a.cardCount;
    if (collectionSort === "value") return (collectionValues?.[b.guid] ?? 0) - (collectionValues?.[a.guid] ?? 0);
    const aLive = !!locks[a.guid];
    const bLive = !!locks[b.guid];
    if (aLive !== bLive) return aLive ? -1 : 1;
    const aActive = a.guid === activeCollection?.guid;
    const bActive = b.guid === activeCollection?.guid;
    if (aActive !== bActive) return aActive ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  const filtered = query ? sorted.filter((c) => c.name.toLowerCase().includes(query)) : sorted;
  const liveSelectedGuids = sorted.filter((c) => selectedGuids.has(c.guid)).map((c) => c.guid);
  const allVisibleSelected = filtered.length > 0 && filtered.every((c) => selectedGuids.has(c.guid));
  const now = Date.now();

  const stopSelecting = () => {
    setIsSelecting(false);
    setSelectedGuids(new Set());
  };
  const toggleSelected = (guid: string) =>
    setSelectedGuids((previous) => {
      const next = new Set(previous);
      if (next.has(guid)) next.delete(guid);
      else next.add(guid);
      return next;
    });
  const confirmBulkAction = async () => {
    const action = bulkAction;
    setBulkAction(null);
    if (!action) return;
    await runBulkAction(action, liveSelectedGuids);
    stopSelecting();
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 md:gap-2">
        <div className={cn(MOBILE_LIST_CLASS, "gap-1.5 py-3")}>
          <Skeleton className="h-5.5 w-32" />
          <Skeleton className="h-3.5 w-44" />
        </div>
        <div className="flex h-11 items-center gap-6 md:h-7 md:gap-4">
          <Skeleton className="h-3.5 w-12" />
          <Skeleton className="h-3.5 w-14" />
        </div>
        <MobileListSkeleton
          rows={LIBRARY_COLLECTION_SKELETON_ROWS}
          hasTrailing
          rowClassName="min-h-16"
        />
      </div>
    );
  }
  if (isError && sorted.length === 0) {
    return (
      <LoadErrorCallout
        message={tCollections("page.loadFailed")}
        onRetry={() => void refetch()}
      />
    );
  }
  if (sorted.length === 0) {
    return (
      <div className="rounded-card bg-card">
        <EmptyState
          icon={IconAlbum}
          title={tCollections("noCollectionsYet")}
          description={tCollections("page.emptyDescription")}
          action={
            <CreateCollectionDialog
              trigger={({ disabled }) => (
                <Button disabled={disabled}>
                  <IconPlus />
                  {tCollections("newCollection")}
                </Button>
              )}
            />
          }
        />
      </div>
    );
  }

  const rowLeading = (collection: Collection) => {
    const lock = locks[collection.guid];
    if (lock) return <MobileIconBadge tone="warning">{getInitials(lock.displayName)}</MobileIconBadge>;
    if (collection.previewImages.length > 0) return <LibraryPreviewFan images={collection.previewImages} />;
    const isActive = collection.guid === activeCollection?.guid;
    return (
      <MobileIconBadge tone={isActive ? "primary" : "neutral"}>
        {isActive ? <IconScan /> : <IconAlbum />}
      </MobileIconBadge>
    );
  };

  return (
    <div className="flex flex-col gap-3 md:gap-2">
      {!isSelecting && <LibrarySummary />}
      {sorted.length >= MOBILE_HOME_SEARCH_MIN_COLLECTIONS && (
        <DeferredSearchInput
          value={searchQuery}
          onValueChange={setSearchQuery}
          placeholder={t("library.searchPlaceholder")}
          variant="mobile"
        />
      )}
      <LibraryValueModeSwitch value={valueMode} onChange={setValueMode} />
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-sm font-semibold">
          {t("library.collectionsCount", { count: filtered.length })}
        </h2>
        <div className="flex items-center gap-1.5">
          <MobileSortMenu
            label={t("library.sortLabel")}
            value={collectionSort}
            options={LIBRARY_COLLECTION_SORTS.map((sort) => ({
              value: sort,
              label: t(`library.sortOptions.${sort}`),
            }))}
            onChange={setCollectionSort}
          />
          <Button
            variant="ghost"
            className={MOBILE_PILL_BUTTON_SM_CLASS}
            aria-pressed={isSelecting}
            onClick={() => (isSelecting ? stopSelecting() : setIsSelecting(true))}
          >
            {isSelecting ? t("library.doneSelecting") : t("library.select")}
          </Button>
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-card bg-card">
          <EmptyState
            icon={IconAlbum}
            title={t("library.noSearchResultsTitle")}
            description={t("library.noSearchResultsDescription")}
          />
        </div>
      ) : (
        <div className={MOBILE_LIST_CLASS}>
          {filtered.map((collection) => {
            const lock = locks[collection.guid];
            const isOwn = lock?.userId === currentUserId;
            const isActive = collection.guid === activeCollection?.guid;
            const value = overview?.collectionValues[collection.guid];
            const change = changeOf(collection.guid);
            const isChecked = selectedGuids.has(collection.guid);
            const content = (
              <>
                {isSelecting && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-md border border-input [&_svg]:size-3.5",
                      isChecked && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {isChecked && <IconCheck />}
                  </span>
                )}
                <span className="flex w-10 shrink-0 justify-center">{rowLeading(collection)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{collection.name}</span>
                  <span className="block truncate text-xs font-normal text-foreground/70">
                    {[
                      lock ? (isOwn ? t("live.yourSession") : t("live.scanning")) : isActive ? tCollections("page.activeBadge") : null,
                      collection.game?.name,
                      tScanner("cardCount", { count: collection.cardCount }),
                      change.addedToday > 0 ? t("library.addedToday", { count: change.addedToday }) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {!lock && (
                    <span className="block truncate text-xs font-normal text-foreground/70">
                      {t("library.updatedAgo", { time: relativeTimeLabel(collection.updatedAt, t, i18n.language, now) })}
                    </span>
                  )}
                </span>
                {valueMode === "change" ? (
                  <CollectionChangeTrend
                    values={change.values}
                    baseline={change.baseline}
                    change={change.change}
                    noChangeLabel={t("library.noChange")}
                    label={change.label}
                    isLoading={change.isLoading}
                  />
                ) : (
                  value != null && (
                    <span className="flex shrink-0 flex-col items-end gap-0.5">
                      <span className="font-semibold tabular-nums">
                        <CompactPrice value={value} />
                      </span>
                      {change.change && change.change.direction !== "flat" && (
                        <ValueChangeText change={change.change} className="max-w-28" />
                      )}
                    </span>
                  )
                )}
              </>
            );
            return isSelecting ? (
              <button
                key={collection.guid}
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                aria-label={tCollections("selection.select", { name: collection.name })}
                className={cn(MOBILE_LIST_ROW_CLASS, "min-h-16")}
                onClick={() => toggleSelected(collection.guid)}
              >
                {content}
              </button>
            ) : (
              <Link
                key={collection.guid}
                to={collectionViewPath(collection.guid)}
                className={cn(MOBILE_LIST_ROW_CLASS, "min-h-16")}
              >
                {content}
              </Link>
            );
          })}
        </div>
      )}
      {isSelecting && (
        <CollectionSelectionIsland
          selectedCount={liveSelectedGuids.length}
          allVisibleSelected={allVisibleSelected}
          disabled={isMutating || isBulkRunning}
          onToggleAllVisible={() =>
            setSelectedGuids(
              allVisibleSelected
                ? new Set()
                : new Set([...selectedGuids, ...filtered.map((c) => c.guid)]),
            )
          }
          onClear={() => setSelectedGuids(new Set())}
          onEmpty={() => setEmptyChoiceOpen(true)}
          onDelete={() => setBulkAction("delete")}
        />
      )}
      <EmptyCollectionDialog
        targets={
          emptyChoiceOpen
            ? sorted.filter((c) => selectedGuids.has(c.guid)).map((c) => ({ guid: c.guid, name: c.name }))
            : []
        }
        onOpenChange={(open) => {
          if (!open) setEmptyChoiceOpen(false);
        }}
        onChooseDelete={() => {
          setEmptyChoiceOpen(false);
          setBulkAction("empty");
        }}
      />
      <DeleteDialog
        open={bulkAction !== null}
        onOpenChange={(open) => {
          if (!open) setBulkAction(null);
        }}
        title={
          bulkAction === "empty"
            ? tCollections("selection.emptyTitle", { count: liveSelectedGuids.length })
            : tCollections("selection.deleteTitle", { count: liveSelectedGuids.length })
        }
        description={
          bulkAction === "empty"
            ? tCollections("selection.emptyDescription")
            : tCollections("selection.deleteDescription")
        }
        confirm={{ type: "keyword" }}
        confirmLabel={bulkAction === "empty" ? tCollections("emptyDialog.confirmLabel") : undefined}
        onConfirm={() => void confirmBulkAction()}
      />
    </div>
  );
}
