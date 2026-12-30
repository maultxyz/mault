import { CompactCount, CompactPrice } from "@/components/compact-value";
import { Sparkline } from "@/components/sparkline";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useCardFilters } from "@/features/cards/api/use-card-filters";
import { useCollectionCardsSummary } from "@/features/collections/api/use-collection-cards";
import {
  piScanHoldsPort,
  resetPiScanSessionStats,
} from "@/features/scanner/api/pi-scan-session";
import {
  useScanElapsedMs,
  useScannedCards,
} from "@/features/scanner/api/use-scanned-cards";
import { bucketScanTimes } from "@/features/scanner/lib/scan-rate";
import {
  piScanElapsedMs,
  piScanSinceStartMs,
} from "@/features/scanner/lib/pi-scan-status";
import { usePersistedState } from "@/hooks/use-persisted-state";
import {
  applyPiScanState,
  getPiScanState,
  subscribePiScan,
} from "@/features/scanner/lib/pi-scan-store";
import { useNow } from "@/hooks/use-now";
import {
  SCAN_RATE_BUCKET_COUNT,
  SCAN_RATE_BUCKET_MS,
  SCAN_RATE_REFRESH_MS,
  SCAN_STATS_SKELETON_TILE_KEYS,
  SCAN_STATS_SUMMARY_SEPARATOR,
} from "@/lib/constants/scanner";
import {
  SCAN_RATE_MODE_STORAGE_KEY,
  SCAN_STATS_PANEL_EXPANDED_STORAGE_KEYS,
} from "@/lib/constants/storage-keys";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import { usePriceSource } from "@/hooks/use-price-source";
import { formatElapsed } from "@/lib/format";
import type { ScanRateMode, ScanStatsProps } from "@/lib/interfaces/scanner";
import { parseScanRateMode } from "@/features/scanner/lib/scan-rate-mode";
import { cn } from "@/lib/utils";
import { CollapsibleStatPanel } from "@/features/scanner/components/collapsible-stat-panel";
import { ScanStatsUnmatchedRow } from "@/features/scanner/components/scan-stats-unmatched-row";
import { IconRestore } from "@tabler/icons-react";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

export function ScanStats({ className, scrollable = true }: ScanStatsProps) {
  const Container = scrollable ? ScrollArea : "div";
  const { t } = useTranslation("scanner");
  const [expandedSets, setExpandedSets] = useState(false);
  const {
    isTimerActive,
    recentScanTimes,
    sessionScanCount,
    resetSessionStats,
    unmatchedCount,
    scanTimer,
  } = useScannedCards();
  const [rateMode, setRateMode] = usePersistedState<ScanRateMode>(
    SCAN_RATE_MODE_STORAGE_KEY,
    parseScanRateMode,
  );
  const elapsedMs = useScanElapsedMs();
  const piScan = useSyncExternalStore(subscribePiScan, getPiScanState);
  const piLive =
    piScanHoldsPort(piScan) ||
    (piScan.phase === "stopped" && !isTimerActive && piScan.startedAt != null);
  const clock = useNow(1000);
  const now = useNow(SCAN_RATE_REFRESH_MS);
  const piTimes = useRef<number[]>([]);
  const piSeen = useRef(0);
  if (!piLive) {
    piTimes.current = [];
    piSeen.current = 0;
  } else if (piScan.cardsScanned < piSeen.current) {
    piTimes.current = [];
    piSeen.current = piScan.cardsScanned;
  } else if (piScan.cardsScanned !== piSeen.current) {
    const added = piScan.cardsScanned - piSeen.current;
    if (added > 0) {
      for (let i = 0; i < added; i++) piTimes.current.push(clock);
    }
    piSeen.current = piScan.cardsScanned;
  }
  const shownElapsed = piLive ? piScanElapsedMs(piScan, clock) : elapsedMs;
  const shownSinceStart = piLive
    ? piScanSinceStartMs(piScan, clock)
    : scanTimer.getSinceStartMs(clock);
  const shownCount = piLive ? piScan.cardsScanned : sessionScanCount;
  const shownRunning = piLive ? piScan.phase === "running" : isTimerActive;
  const shownTimes = piLive ? piTimes.current : recentScanTimes;
  const resetShownSession = () => {
    if (!piLive) {
      resetSessionStats();
      return;
    }
    void resetPiScanSessionStats().then((result) => {
      if (result.data) applyPiScanState(result.data);
    });
  };
  const { filters, toggleRarity, toggleColor, toggleSet } = useCardFilters();
  const query = useMemo(() => ({ ...ALL_CARDS_QUERY, filters }), [filters]);
  const {
    displayStats: stats,
    isPending: statsPending,
    isError: statsLoadFailed,
    refetch: refetchStats,
  } = useCollectionCardsSummary(query);
  const { format, formatCompact } = usePriceSource();

  if (!stats && statsLoadFailed) {
    return (
      <div data-tour="scan-stats">
        <LoadErrorCallout
          message={t("scanStats.loadFailed")}
          onRetry={refetchStats}
        />
      </div>
    );
  }

  if (!stats && statsPending) {
    return (
      <div
        data-tour="scan-stats"
        role="status"
        aria-label={t("scanStats.loading")}
        className={cn(
          "@container rounded-lg",
          scrollable && "min-h-0",
          className,
        )}
      >
        <div className="flex flex-col gap-2 @2xl:grid @2xl:grid-cols-2 @2xl:items-start @5xl:grid-cols-3">
          {SCAN_STATS_SKELETON_TILE_KEYS.map((key) => (
            <div
              key={key}
              className="flex items-center gap-2 rounded-card border bg-card p-3"
            >
              <Skeleton className="h-3 w-16 shrink-0 rounded-sm" />
              <Skeleton className="h-3 w-1/3 rounded-sm" />
              <Skeleton className="ml-auto size-4 shrink-0 rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div data-tour="scan-stats" className="flex flex-col gap-2">
        <div className="rounded-card border bg-card p-3 md:p-2.5 text-xs font-semibold text-foreground/70">
          {t("scanStats.emptyState")}
        </div>
        <div className="rounded-card border bg-card empty:hidden">
          <ScanStatsUnmatchedRow />
        </div>
      </div>
    );
  }

  const visibleSets = expandedSets ? stats.sets : stats.sets.slice(0, 5);
  const rateElapsed = rateMode === "sinceStart" ? shownSinceStart : shownElapsed;
  const cardsPerHour =
    rateElapsed > 0 ? Math.round((shownCount / rateElapsed) * 3_600_000) : null;
  const overviewSummary = [
    t("scanStats.summaryCards", { count: stats.totalCount }),
    stats.hasPricing ? formatCompact(stats.totalValue) : null,
    cardsPerHour !== null
      ? t("scanStats.summaryRate", { rate: cardsPerHour })
      : null,
    unmatchedCount > 0
      ? t("scanStats.summaryUnmatched", { count: unmatchedCount })
      : null,
  ]
    .filter(Boolean)
    .join(SCAN_STATS_SUMMARY_SEPARATOR);
  const countsSummary = (entries: { label: string; count: number }[]) =>
    entries
      .map((entry) => `${entry.label} ${entry.count}`)
      .join(SCAN_STATS_SUMMARY_SEPARATOR);

  const statCards: {
    label: string;
    value: React.ReactNode;
    indicator?: boolean;
    trend?: number[];
    action?: React.ReactNode;
  }[] = [
    {
      label: t("totalCards"),
      value: <CompactCount value={stats.totalCount} />,
    },
    { label: t("unique"), value: <CompactCount value={stats.uniqueCount} /> },
  ];
  if (stats.hasPricing) {
    statCards.push(
      {
        label: t("scanStats.totalValue"),
        value: <CompactPrice value={stats.totalValue} />,
      },
      {
        label: t("scanStats.avgValue"),
        value: <CompactPrice value={stats.avgValue} />,
      },
    );
  }
  statCards.push(
    {
      label: t("scanStats.sessionTime"),
      value: formatElapsed(shownElapsed),
      indicator: shownRunning,
      action: (
        <Button
          size="icon"
          variant="ghost"
          className="-my-1.5 ml-auto"
          aria-label={t("scanStats.resetSession")}
          title={t("scanStats.resetSession")}
          disabled={shownElapsed === 0 && shownCount === 0}
          onClick={resetShownSession}
        >
          <IconRestore />
        </Button>
      ),
    },
    {
      label: t("scanStats.cardsPerHour"),
      value: cardsPerHour !== null ? String(cardsPerHour) : "-",
      action: (
        <Button
          size="sm"
          variant={rateMode === "sinceStart" ? "secondary" : "ghost"}
          className="-my-1.5 ml-auto"
          aria-pressed={rateMode === "sinceStart"}
          title={t("scanStats.rateSinceStartDescription")}
          onClick={() =>
            setRateMode(rateMode === "sinceStart" ? "active" : "sinceStart")
          }
        >
          {t("scanStats.rateSinceStart")}
        </Button>
      ),
      trend:
        shownTimes.length > 0
          ? bucketScanTimes(
              shownTimes,
              now,
              SCAN_RATE_BUCKET_MS,
              SCAN_RATE_BUCKET_COUNT,
            )
          : undefined,
    },
  );

  return (
    <Container
      className={cn(
        "@container rounded-lg",
        scrollable && "min-h-0",
        className,
      )}
      data-tour="scan-stats"
    >
      <div
        className={cn(
          "flex flex-col gap-2 text-sm @2xl:grid @2xl:grid-cols-2 @2xl:items-start @5xl:grid-cols-3",
          scrollable && "pr-3",
        )}
      >
        <CollapsibleStatPanel
          heading={t("scanStats.heading")}
          collapsedSummary={overviewSummary}
          showLiveIndicator={shownRunning}
          expandedStorageKey={SCAN_STATS_PANEL_EXPANDED_STORAGE_KEYS.overview}
        >
          <div className="grid grid-cols-2">
            {statCards.map((card, i) => (
              <StatCard
                key={card.label}
                label={card.label}
                value={card.value}
                indicator={card.indicator}
                action={card.action}
                className={cn(
                  i % 2 === 0 && "border-r",
                  i < statCards.length - 2 && "border-b",
                  "border-border",
                )}
              >
                {card.trend && (
                  <Sparkline
                    className="mt-1"
                    values={card.trend}
                    ariaLabel={t("scanStats.scanRateTrend")}
                    formatPoint={(count, index) =>
                      index === card.trend!.length - 1
                        ? t("scanStats.scanRateNow", { count })
                        : t("scanStats.scanRatePoint", {
                            count,
                            minutes: card.trend!.length - 1 - index,
                          })
                    }
                  />
                )}
              </StatCard>
            ))}
          </div>
          <ScanStatsUnmatchedRow />
          {stats.mostValuable && (
            <div className="border-t border-border p-3">
              <p className="text-xs text-foreground/70">
                {t("mostValuable")}
              </p>
              <div className="flex flex-row justify-between items-center">
                <p className="text-xs font-semibold truncate">
                  {stats.mostValuable.name}
                </p>
                <p className="text-xs text-foreground/70">
                  {format(stats.mostValuable.price)}
                </p>
              </div>
            </div>
          )}
        </CollapsibleStatPanel>
        {stats.rarities.length > 0 && (
          <CollapsibleStatPanel
            heading={t("byRarity")}
            collapsedSummary={countsSummary(stats.rarities)}
            expandedStorageKey={SCAN_STATS_PANEL_EXPANDED_STORAGE_KEYS.rarity}
          >
            <div className="flex flex-col gap-1 p-2">
              {stats.rarities.map((r) => {
                const active = filters.rarities.includes(r.key);
                return (
                  <button
                    key={r.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleRarity(r.key)}
                    className={cn(
                      "flex items-center justify-between text-xs rounded-sm px-1 -mx-1 py-0.5 cursor-pointer transition-colors",
                      active ? "bg-primary/15" : "hover:bg-foreground/6",
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <div
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: r.bg }}
                      />
                      <span className={active ? "font-medium" : undefined}>
                        {r.label}
                      </span>
                    </div>
                    <span className="text-foreground/70">{r.count}</span>
                  </button>
                );
              })}
            </div>
          </CollapsibleStatPanel>
        )}
        {stats.colors.length > 0 && (
          <CollapsibleStatPanel
            heading={t("scanStats.byColor")}
            collapsedSummary={countsSummary(stats.colors)}
            expandedStorageKey={SCAN_STATS_PANEL_EXPANDED_STORAGE_KEYS.color}
          >
            <div className="flex flex-col gap-1 p-2">
              {stats.colors.map((c) => {
                const active = filters.colors.includes(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleColor(c.key)}
                    className={cn(
                      "flex items-center justify-between text-xs rounded-sm px-1 -mx-1 py-0.5 cursor-pointer transition-colors",
                      active ? "bg-primary/15" : "hover:bg-foreground/6",
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <div
                        className="size-2.5 rounded-full border border-border"
                        style={{ backgroundColor: c.bg }}
                      />
                      <span className={active ? "font-medium" : undefined}>
                        {c.label}
                      </span>
                    </div>
                    <span className="text-foreground/70">{c.count}</span>
                  </button>
                );
              })}
            </div>
          </CollapsibleStatPanel>
        )}
        <CollapsibleStatPanel
          heading={t("scanStats.bySet")}
          collapsedSummary={countsSummary(
            stats.sets.map((set) => ({ label: set.name, count: set.count })),
          )}
          expandedStorageKey={SCAN_STATS_PANEL_EXPANDED_STORAGE_KEYS.set}
        >
          <div className="flex flex-col gap-1 p-2">
            {visibleSets.map((s) => {
              const active = filters.sets.includes(s.code);
              return (
                <button
                  key={s.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSet(s.code)}
                  className={cn(
                    "flex items-center justify-between text-xs gap-2 rounded-sm px-1 -mx-1 py-0.5 cursor-pointer transition-colors",
                    active ? "bg-primary/15" : "hover:bg-foreground/6",
                  )}
                >
                  <span
                    className={cn("truncate", active && "font-medium")}
                    title={s.name}
                  >
                    {s.name}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-foreground/70">{s.count}</span>
                    <span className="text-foreground/70 text-right">
                      {format(s.value)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          {stats.sets.length > 5 && (
            <button
              type="button"
              className="text-xs text-primary hover:underline mx-2 mb-2"
              onClick={() => setExpandedSets((prev) => !prev)}
            >
              {expandedSets
                ? t("scanStats.showLess")
                : t("scanStats.showAllSets", { count: stats.sets.length })}
            </button>
          )}
        </CollapsibleStatPanel>
      </div>
    </Container>
  );
}

function StatCard({
  label,
  value,
  className,
  indicator,
  action,
  children,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
  indicator?: boolean;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation("scanner");
  return (
    <div className={`p-3 ${className ?? ""}`}>
      <div className="flex items-center gap-1.5">
        <p className="text-xs text-foreground/70">
          {label}
        </p>
        {indicator !== undefined && (
          <span
            role="img"
            aria-label={
              indicator ? t("scannerPip.sorting") : t("scannerPip.paused")
            }
            className={`size-1.5 rounded-full shrink-0 ${indicator ? "bg-success animate-pulse" : "bg-muted-foreground/40"}`}
          />
        )}
        {action}
      </div>
      <p className="text-sm font-semibold">{value}</p>
      {children}
    </div>
  );
}
