import { Button } from "@/components/ui/button";
import { useScanElapsedMs } from "@/features/scanner/api/use-scanned-cards";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { SessionWrappedToggle } from "@/components/session-wrapped-toggle";
import {
  downloadCollectionCsv,
  type ExportAdapter,
} from "@/features/cards/lib/export";
import { useExportListingPrompt } from "@/features/cards/api/use-export-listing-prompt";
import {
  useIncludesUnmatchedExportCards,
  warnAboutUnmatchedExportCards,
} from "@/features/cards/api/use-unmatched-export-cards-warning";
import { ExportListingDialog } from "@/features/cards/components/export-listing-dialog";
import { useExportAdapters } from "@/features/csv-export-templates/api/use-export-adapters";
import { ExportFormatMenuItems } from "@/features/csv-export-templates/components/export-format-menu-items";
import { WrappedStoryDialog } from "@/features/cards/components/wrapped-story-dialog";
import {
  collectionCardsCountQueryOptions,
  loadCollectionCardIds,
} from "@/features/collections/api/collection-cards";
import { useCollectionCardsSummary } from "@/features/collections/api/use-collection-cards";
import { useViewedCollection } from "@/features/collections/api/use-viewed-collection";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { usePriceSource } from "@/hooks/use-price-source";
import { formatElapsed } from "@/lib/format";
import { ALL_CARDS_QUERY, NEW_CARDS_QUERY } from "@/lib/constants/card-filters";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  buildWrappedSlides,
  cardsPerHour,
  EMPTY_CARD_FILTERS,
  type MarketplaceKey,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import {
  IconChevronDown,
  IconDownload,
  IconLoader2,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SessionSummaryDialogProps } from "@/lib/interfaces/cards";
import { StatCell } from "@/components/stat-cell";

export function SessionSummaryDialog({
  open,
  onOpenChange,
  collectionGuid,
  sessionScanCount,
  collectionName,
  onExported,
  gridFilters,
  gridFilterCount,
}: SessionSummaryDialogProps) {
  const elapsedMs = useScanElapsedMs(open);
  const { t } = useTranslation("cards");
  const { format } = usePriceSource();
  const [includeDownloaded, setIncludeDownloaded] = useState(false);
  const [applyGridFilters, setApplyGridFilters] = useState(false);
  const [combineDuplicates, setCombineDuplicates] = useState(true);

  const { collection: activeCollection } = useViewedCollection();

  const { summary, allStats: stats, totalCount } = useCollectionCardsSummary(NEW_CARDS_QUERY, {
    isEnabled: open,
  });
  const previouslyDownloadedCount = summary
    ? summary.all.totalCount - summary.filtered.totalCount
    : 0;
  const [downloading, setDownloading] = useState(false);
  const exportQuery = {
    ...ALL_CARDS_QUERY,
    filters: {
      ...(applyGridFilters ? gridFilters : EMPTY_CARD_FILTERS),
      hideDownloaded: !includeDownloaded,
    },
  };
  const { data: exportCount } = useQuery({
    ...collectionCardsCountQueryOptions(collectionGuid, exportQuery),
    enabled: open && !!collectionGuid,
  });
  const exportCardCount = exportCount?.totalCount ?? 0;
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  const wrappedEnabled = orgSettings?.sessionWrappedEnabled ?? true;

  const gameKey = activeCollection?.game?.key;
  const exportGameKeys = useMemo(() => [gameKey], [gameKey]);
  const exportAdapters = useExportAdapters(exportGameKeys);

  const slides = useMemo(
    () =>
      buildWrappedSlides(stats, elapsedMs, sessionScanCount, wrappedEnabled),
    [stats, elapsedMs, sessionScanCount, wrappedEnabled],
  );

  const includesUnmatchedCards = useIncludesUnmatchedExportCards();

  async function handleDownload(adapter: ExportAdapter, listedOn?: MarketplaceKey | null) {
    if (!collectionGuid) return;
    setDownloading(true);
    try {
      const scanIds = await loadCollectionCardIds(collectionGuid, exportQuery);
      const unmatchedCards = await downloadCollectionCsv(collectionGuid, adapter, collectionName, {
        scanIds,
        combineDuplicates,
        listedOn,
        includesUnmatchedCards,
      });
      onOpenChange(false);
      await warnAboutUnmatchedExportCards(adapter, unmatchedCards, collectionName);
      onExported(scanIds);
    } catch (err) {
      console.error("Failed to download export:", err);
      toast.error(t("sessionSummaryDialog.downloadFailed"));
    } finally {
      setDownloading(false);
    }
  }

  const exportListingPrompt = useExportListingPrompt(handleDownload, exportCardCount);

  const pace = cardsPerHour(sessionScanCount, elapsedMs);

  const summaryCells: { label: string; value: string }[] = [
    { label: t("sessionSummaryDialog.totalCards"), value: String(totalCount) },
    { label: t("sessionSummaryDialog.unique"), value: stats ? String(stats.uniqueCount) : "-" },
  ];
  if (stats?.hasPricing) {
    summaryCells.push(
      { label: t("sessionSummaryDialog.totalValue"), value: format(stats.totalValue) },
      { label: t("sessionSummaryDialog.avgValue"), value: format(stats.avgValue) },
    );
  }
  summaryCells.push(
    { label: t("sessionSummaryDialog.duration"), value: formatElapsed(elapsedMs) },
    {
      label: t("sessionSummaryDialog.cardsPerHour"),
      value: pace != null ? String(pace) : "-",
    },
  );
  const summaryCellCols = summaryCells.length % 3 === 0 ? 3 : 2;

  const statsRecap = (
    <div className="flex flex-col gap-3 md:gap-2">
      <div className="divide-y divide-border overflow-hidden rounded-lg bg-foreground/6">
        <div
          className={cn(
            "grid",
            summaryCellCols === 3 ? "grid-cols-3" : "grid-cols-2",
          )}
        >
          {summaryCells.map((cell, i) => (
            <StatCell
              key={cell.label}
              label={cell.label}
              value={cell.value}
              className={cn(
                "p-2.5",
                i % summaryCellCols !== 0 && "border-l",
                i >= summaryCellCols && "border-t",
              )}
            />
          ))}
        </div>
        {stats?.mostValuable && (
          <div className="px-2.5 py-2 flex items-center justify-between gap-2">
            <p className="shrink-0 text-xs text-foreground/70">
              {t("sessionSummaryDialog.mostValuable")}
            </p>
            <div className="flex items-center gap-2 min-w-0">
              <p className="text-xs font-semibold truncate">
                {stats.mostValuable.name}
              </p>
              <p className="text-xs text-foreground/70 shrink-0">
                {format(stats.mostValuable.price)}
              </p>
            </div>
          </div>
        )}
      </div>
      {stats && (
        <div
          className={
            stats.rarities.length > 0
              ? "grid grid-cols-2 gap-3"
              : "grid grid-cols-1 gap-3"
          }
        >
          {stats.rarities.length > 0 && (
            <div className="rounded-lg bg-foreground/6 p-2.5">
              <p className="mb-1.5 text-xs text-foreground/70">
                {t("sessionSummaryDialog.byRarity")}
              </p>
              <div className="flex flex-col gap-1">
                {stats.rarities.map((r) => (
                  <div
                    key={r.key}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-1.5">
                      <div
                        className="size-2 rounded-full shrink-0"
                        style={{ backgroundColor: r.bg }}
                      />
                      <span>{r.label}</span>
                    </div>
                    <span className="text-foreground/70">{r.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="rounded-lg bg-foreground/6 p-2.5">
            <p className="mb-1.5 text-xs text-foreground/70">
              {t("sessionSummaryDialog.topSets")}
            </p>
            <div className="flex flex-col gap-1">
              {stats.sets.slice(0, 5).map((s) => (
                <div
                  key={s.code}
                  className="flex items-center justify-between text-xs gap-1"
                >
                  <span
                    className="truncate text-foreground/70"
                    title={s.name}
                  >
                    {s.name}
                  </span>
                  <span className="shrink-0">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {previouslyDownloadedCount > 0 && (
        <label className="flex items-center justify-between gap-1.5 text-sm text-foreground/70">
          {t("sessionSummaryDialog.includePreviouslyDownloaded")}
          <Switch
            size="sm"
            aria-label={t("sessionSummaryDialog.includePreviouslyDownloaded")}
            checked={includeDownloaded}
            onCheckedChange={setIncludeDownloaded}
          />
        </label>
      )}
      {gridFilterCount > 0 && (
        <label className="flex items-center justify-between gap-1.5 text-sm text-foreground/70">
          {t("sessionSummaryDialog.applyGridFilters", { count: gridFilterCount })}
          <Switch
            size="sm"
            aria-label={t("sessionSummaryDialog.applyGridFilters", {
              count: gridFilterCount,
            })}
            checked={applyGridFilters}
            onCheckedChange={setApplyGridFilters}
          />
        </label>
      )}
      <label className="flex items-center justify-between gap-1.5 text-sm text-foreground/70">
        {t("sessionSummaryDialog.combineDuplicates")}
        <Switch
          size="sm"
          aria-label={t("sessionSummaryDialog.combineDuplicates")}
          checked={combineDuplicates}
          onCheckedChange={setCombineDuplicates}
        />
      </label>
      {wrappedEnabled && (
        <label className="flex items-center justify-between gap-1.5 text-sm text-foreground/70">
          {t("sessionSummaryDialog.sessionWrappedToggle")}
          <SessionWrappedToggle size="sm" />
        </label>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button disabled={exportCardCount === 0 || downloading} className="w-full" />}
        >
          {downloading ? (
            <IconLoader2 className="animate-spin motion-reduce:animate-none" />
          ) : (
            <IconDownload />
          )}
          {downloading
            ? t("sessionSummaryDialog.exporting")
            : t("sessionSummaryDialog.download", { count: exportCardCount })}
          <IconChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center">
          <ExportFormatMenuItems
            adapters={exportAdapters}
            onSelect={exportListingPrompt.startExport}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  return (
    <WrappedStoryDialog
      open={open}
      onOpenChange={onOpenChange}
      slides={slides}
      collectionName={collectionName}
      outroTitle={t("sessionSummaryDialog.title")}
      outro={statsRecap}
    >
      <ExportListingDialog {...exportListingPrompt.dialog} drawerOnMobile={false} />
    </WrappedStoryDialog>
  );
}
