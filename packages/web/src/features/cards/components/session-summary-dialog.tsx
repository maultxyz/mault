import { Button } from "@/components/ui/button";
import { useScanElapsedMs } from "@/features/scanner/api/use-scanned-cards";
import {
  DialogDescription,
  DialogOverlay,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { buildWrappedSlides } from "@/features/cards/lib/wrapped-slides";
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
import { EMPTY_CARD_FILTERS, type MarketplaceKey } from "@magic-vault/shared";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useQuery } from "@tanstack/react-query";
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconCoin,
  IconCrown,
  IconDownload,
  IconFlame,
  IconLayoutGrid,
  IconLoader2,
  IconPalette,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconSparkles,
  IconStack2,
  IconStars,
  IconTrophy,
  IconX,
} from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
  type TouchEvent,
} from "react";
import { useTranslation } from "react-i18next";
import type {
  SessionSummaryDialogProps,
  WrappedStorySlide,
} from "@/lib/interfaces/cards";
import {
  WRAPPED_BLOB_POSITIONS,
  WRAPPED_GRAIN_OVERLAY,
  WRAPPED_SLIDE_DURATION_MS,
  WRAPPED_SLIDE_MESH,
} from "@/lib/constants/cards";
import { StatCell } from "@/components/stat-cell";

function meshBackground(colors: string[]): string {
  return colors
    .map(
      (color, i) =>
        `radial-gradient(at ${WRAPPED_BLOB_POSITIONS[i % WRAPPED_BLOB_POSITIONS.length]}, ${color}, transparent 60%)`,
    )
    .join(", ");
}

function MeshBackground({ base, colors }: { base: string; colors: string[] }) {
  const { durationS, direction } = useMemo(
    () => ({
      durationS: 16 + Math.random() * 18, // ~16-34s per rotation - slow
      direction: Math.random() < 0.5 ? "normal" : "reverse",
    }),
    [],
  );

  return (
    <div
      className="absolute -z-10 inset-0 overflow-hidden"
      style={{ backgroundColor: base }}
    >
      <div
        className="absolute -inset-1/2 animate-[wrapped-mesh-spin_1s_linear_infinite] motion-reduce:animate-none"
        style={{
          backgroundImage: meshBackground(colors),
          animationDuration: `${durationS}s`,
          animationDirection: direction,
        }}
      />
    </div>
  );
}

function useCountUp(target: number, active: boolean, durationMs = 1100) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }
    let raf: number;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, target, durationMs]);
  return value;
}

function ProportionBar({
  pct,
  active,
  color,
}: {
  pct: number;
  active: boolean;
  color?: string;
}) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!active) {
      setWidth(0);
      return;
    }
    const id = requestAnimationFrame(() => setWidth(pct));
    return () => cancelAnimationFrame(id);
  }, [active, pct]);
  return (
    <div className="h-2 rounded-full bg-white/20 overflow-hidden">
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${width}%`, backgroundColor: color ?? "white" }}
      />
    </div>
  );
}

function SlideIcon({ children }: { children: ReactNode }) {
  return (
    <div className="flex size-14 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
      {children}
    </div>
  );
}

function SlideBody({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center animate-[wrapped-pop-in_0.5s_ease-out] motion-reduce:animate-none">
      {children}
    </div>
  );
}

function countUpTarget(slide: WrappedStorySlide): number {
  switch (slide.type) {
    case "total":
      return slide.count;
    case "unique":
      return slide.uniqueCount;
    case "value":
      return slide.totalValue;
    case "speed":
      return slide.cardsPerHour ?? 0;
    default:
      return 0;
  }
}

function WrappedSlideContent({
  slide,
  active,
  collectionName,
}: {
  slide: WrappedStorySlide;
  active: boolean;
  collectionName: string;
}) {
  const { t } = useTranslation("cards");
  const { format } = usePriceSource();
  const iconClass = "size-7 text-white";
  const countUpValue = useCountUp(countUpTarget(slide), active);

  switch (slide.type) {
    case "intro":
      return (
        <SlideBody>
          <SlideIcon>
            <IconSparkles className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.intro.eyebrow")}
          </p>
          <h2 className="text-4xl font-heading font-bold text-balance">
            {t("sessionWrapped.intro.title", { collectionName })}
          </h2>
          <p className="text-white/70">{t("sessionWrapped.intro.subtitle")}</p>
        </SlideBody>
      );

    case "total": {
      const value = Math.round(countUpValue);
      return (
        <SlideBody>
          <SlideIcon>
            <IconStack2 className={iconClass} />
          </SlideIcon>
          <p className="text-7xl font-heading font-bold tabular-nums">
            {value}
          </p>
          <p className="text-lg font-medium">{t("sessionWrapped.total.title")}</p>
        </SlideBody>
      );
    }

    case "unique": {
      const value = Math.round(countUpValue);
      const percent =
        slide.totalCount > 0
          ? Math.round((slide.uniqueCount / slide.totalCount) * 100)
          : 0;
      return (
        <SlideBody>
          <SlideIcon>
            <IconLayoutGrid className={iconClass} />
          </SlideIcon>
          <p className="text-7xl font-heading font-bold tabular-nums">
            {value}
          </p>
          <p className="text-lg font-medium">
            {t("sessionWrapped.unique.title")}
          </p>
          <p className="text-white/70">
            {t("sessionWrapped.unique.subtitle", { percent })}
          </p>
        </SlideBody>
      );
    }

    case "set":
      return (
        <SlideBody>
          <SlideIcon>
            <IconTrophy className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.set.eyebrow")}
          </p>
          <h2 className="text-4xl font-heading font-bold text-balance">
            {slide.name}
          </h2>
          <p className="text-white/70">
            {t("sessionWrapped.set.subtitle", { count: slide.count })}
          </p>
        </SlideBody>
      );

    case "rarity":
      return (
        <SlideBody>
          <SlideIcon>
            <IconStars className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.rarity.eyebrow")}
          </p>
          <div className="flex w-full max-w-xs flex-col gap-2.5 pt-2">
            {slide.rarities.map((r) => (
              <div key={r.key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{r.label}</span>
                  <span className="text-white/70 tabular-nums">{r.count}</span>
                </div>
                <ProportionBar
                  pct={slide.total > 0 ? (r.count / slide.total) * 100 : 0}
                  active={active}
                  color={r.bg}
                />
              </div>
            ))}
          </div>
        </SlideBody>
      );

    case "color":
      return (
        <SlideBody>
          <SlideIcon>
            <IconPalette className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.color.eyebrow")}
          </p>
          <div className="flex items-center gap-3">
            <div
              className="size-10 rounded-full border-2 border-white/40 shadow-lg"
              style={{ backgroundColor: slide.bg }}
            />
            <h2 className="text-4xl font-heading font-bold">{slide.label}</h2>
          </div>
          <p className="text-white/70">
            {t("sessionWrapped.color.subtitle", {
              count: slide.count,
              total: slide.total,
            })}
          </p>
        </SlideBody>
      );

    case "mvp":
      return (
        <SlideBody>
          <SlideIcon>
            <IconCrown className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.mvp.eyebrow")}
          </p>
          <h2 className="text-3xl font-heading font-bold text-balance px-4">
            {slide.name}
          </h2>
          <p className="text-2xl font-semibold tabular-nums">
            {format(slide.price)}
          </p>
        </SlideBody>
      );

    case "value": {
      const value = countUpValue;
      return (
        <SlideBody>
          <SlideIcon>
            <IconCoin className={iconClass} />
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.value.eyebrow")}
          </p>
          <p className="text-6xl font-heading font-bold tabular-nums">
            {format(value)}
          </p>
          <p className="text-white/70">
            {t("sessionWrapped.value.avgLabel")} {format(slide.avgValue)}
          </p>
        </SlideBody>
      );
    }

    case "speed": {
      const rate = slide.cardsPerHour ?? 0;
      const pace =
        slide.cardsPerHour == null
          ? null
          : rate >= 150
            ? "fast"
            : rate >= 50
              ? "medium"
              : "slow";
      return (
        <SlideBody>
          <SlideIcon>
            {pace === "fast" ? (
              <IconFlame className={iconClass} />
            ) : (
              <IconClock className={iconClass} />
            )}
          </SlideIcon>
          <p className="text-sm font-medium uppercase tracking-widest text-white/70">
            {t("sessionWrapped.speed.eyebrow")}
          </p>
          {slide.cardsPerHour != null && (
            <p className="text-6xl font-heading font-bold tabular-nums">
              {Math.round(countUpValue)}
            </p>
          )}
          {slide.cardsPerHour != null && (
            <p className="text-lg font-medium">
              {t("sessionWrapped.speed.unit")}
            </p>
          )}
          {pace && (
            <p className="text-white/70">
              {t(`sessionWrapped.speed.${pace}`)} ·{" "}
              {formatElapsed(slide.elapsedMs)}
            </p>
          )}
        </SlideBody>
      );
    }
  }
}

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
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pausedByViewer, setPausedByViewer] = useState(false);
  const [pausedByKeyboardFocus, setPausedByKeyboardFocus] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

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

  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  const clampedIndex = Math.min(index, slides.length - 1);
  const isFirst = clampedIndex === 0;
  const isLast = clampedIndex === slides.length - 1;

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(i + 1, slides.length - 1));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  const skipAll = useCallback(() => {
    setIndex(slides.length - 1);
  }, [slides.length]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, goPrev, goNext]);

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

  function handleTouchStart(e: TouchEvent) {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(e: TouchEvent) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 60) {
      if (dx < 0) goNext();
      else goPrev();
    }
  }

  const pauseWhileKeyboardFocused = {
    onFocus: (event: FocusEvent<HTMLElement>) =>
      setPausedByKeyboardFocus(event.currentTarget.matches(":focus-visible")),
    onBlur: () => setPausedByKeyboardFocus(false),
  };

  useEffect(() => {
    if (!document.activeElement?.matches(":focus-visible")) {
      setPausedByKeyboardFocus(false);
    }
  }, [clampedIndex]);

  const slide = slides[clampedIndex];
  const isOutro = slide.type === "outro";
  const autoAdvance = !isLast;

  const cardsPerHour =
    elapsedMs > 0
      ? Math.round((sessionScanCount / elapsedMs) * 3_600_000)
      : null;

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
      value: cardsPerHour != null ? String(cardsPerHour) : "-",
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
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogOverlay />
        <DialogPrimitive.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[85vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl shadow-popover ring-1 ring-border outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            isOutro
              ? "bg-popover text-popover-foreground"
              : "text-white",
          )}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {!isOutro && (
            <>
              <MeshBackground key={slide.key} {...WRAPPED_SLIDE_MESH[slide.type]} />
              <div
                className="pointer-events-none absolute -z-10 inset-0 opacity-[0.15] mix-blend-overlay"
                style={{ backgroundImage: WRAPPED_GRAIN_OVERLAY }}
              />
            </>
          )}
          <DialogTitle className="sr-only">
            {isOutro
              ? t("sessionSummaryDialog.title")
              : t("sessionWrapped.srTitle", { collectionName })}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("sessionWrapped.srDescription")}
          </DialogDescription>

          {!isOutro && (
            <div className="flex gap-1 px-4 pt-3 shrink-0">
              {slides.map((s, i) => (
                <div
                  key={s.key}
                  className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden"
                >
                  {i < clampedIndex && <div className="h-full w-full bg-white" />}
                  {i === clampedIndex && autoAdvance && (
                    <div
                      className="h-full w-full bg-white origin-left animate-[wrapped-progress_5s_linear_forwards] motion-reduce:animate-none"
                      style={{
                        animationPlayState:
                          paused || pausedByViewer || pausedByKeyboardFocus
                            ? "paused"
                            : "running",
                        animationDuration: `${WRAPPED_SLIDE_DURATION_MS}ms`,
                      }}
                      onAnimationEnd={goNext}
                    />
                  )}
                  {i === clampedIndex && !autoAdvance && (
                    <div className="h-full w-full bg-white" />
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 px-4 pt-3 shrink-0">
            <span
              className={cn(
                "text-xs font-medium truncate",
                isOutro ? "text-foreground/70" : "text-white/70",
              )}
            >
              {isOutro ? t("sessionSummaryDialog.title") : collectionName}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {autoAdvance && (
                <Button
                  aria-label={
                    pausedByViewer
                      ? t("sessionWrapped.play")
                      : t("sessionWrapped.pause")
                  }
                  variant="ghost"
                  size="icon"
                  onClick={() => setPausedByViewer((current) => !current)}
                  className="text-white hover:bg-white/15 hover:text-white"
                >
                  {pausedByViewer ? (
                    <IconPlayerPlayFilled />
                  ) : (
                    <IconPlayerPauseFilled />
                  )}
                </Button>
              )}
              {!isOutro && (
                <Button
                  variant="ghost"
                  onClick={skipAll}
                  {...pauseWhileKeyboardFocused}
                  className="text-white/80 hover:bg-white/15 hover:text-white"
                >
                  {t("sessionWrapped.skipAll")}
                </Button>
              )}
              <DialogPrimitive.Close
                render={
                  <Button
                    aria-label={t("common:a11y.close")}
                    variant="ghost"
                    size="icon"
                    {...pauseWhileKeyboardFocused}
                    className={
                      isOutro ? undefined : "text-white hover:bg-white/15 hover:text-white"
                    }
                  />
                }
              >
                <IconX />
                <span className="sr-only">{t("sessionSummaryDialog.close")}</span>
              </DialogPrimitive.Close>
            </div>
          </div>

          <div
            className={cn(
              "relative flex-1 min-h-0 overflow-y-auto",
              isOutro ? "px-4 py-3" : "flex items-center justify-center px-6 py-8",
            )}
          >
            {isOutro ? (
              statsRecap
            ) : (
              <WrappedSlideContent
                key={slide.key}
                slide={slide}
                active={true}
                collectionName={collectionName}
              />
            )}
          </div>

          {!isFirst && !isOutro && (
            <button
              type="button"
              onClick={goPrev}
              {...pauseWhileKeyboardFocused}
              className="absolute left-2 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <IconChevronLeft className="size-5" />
              <span className="sr-only">{t("sessionWrapped.previous")}</span>
            </button>
          )}
          {!isLast && (
            <button
              type="button"
              onClick={goNext}
              {...pauseWhileKeyboardFocused}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <IconChevronRight className="size-5" />
              <span className="sr-only">{t("sessionWrapped.next")}</span>
            </button>
          )}
          <ExportListingDialog {...exportListingPrompt.dialog} drawerOnMobile={false} />
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
