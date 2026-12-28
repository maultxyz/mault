import { formatCompactNumber } from "@magic-vault/shared";
import {
  EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS,
  MACHINES_WIDGET_URL,
  WIDGET_SCAN_BAR_DAYS,
} from "@/lib/constants/widgets";
import { SCAN_LOCK_TTL_MS } from "@/lib/constants/stream";
import type {
  ScannerActivityTimelineEntry,
  ScannerActivityTimelineOptions,
  ScannerActivityWidgetProps,
} from "@/lib/interfaces/widgets";

function formatClockTime(timestamp: number, locale: string): string {
  return new Date(timestamp).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
}

function isSameLocalDay(first: number, second: number): boolean {
  return new Date(first).toDateString() === new Date(second).toDateString();
}

export function buildScannerActivityTimeline({
  t,
  locale,
  logo,
  locks,
  collectionNames,
  overview,
  scanActivity,
  latestDeviceAlert,
  recentCards,
  now,
}: ScannerActivityTimelineOptions): ScannerActivityTimelineEntry[] {
  const activeLocks = Object.entries(locks);
  const runningCollectionGuids = new Set(activeLocks.map(([collectionGuid]) => collectionGuid));
  const runs = scanActivity.filter((activity) => runningCollectionGuids.has(activity.collectionGuid));
  const runCardCount = runs.reduce((sum, run) => sum + run.sessionScanCount, 0);
  const scansPerMinute = runs.reduce((sum, run) => sum + run.scansPerMinute, 0);
  const rate = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(scansPerMinute);
  const days = overview.scansByDay.slice(-WIDGET_SCAN_BAR_DAYS);
  const hasScansThisWeek = days.some((day) => day.count > 0);
  const lastScanTimestamp = overview.recentCards[0] ? Date.parse(overview.recentCards[0].scannedAt) : null;
  const lastScanTime =
    lastScanTimestamp === null
      ? ""
      : isSameLocalDay(lastScanTimestamp, now)
        ? formatClockTime(lastScanTimestamp, locale)
        : new Date(lastScanTimestamp).toLocaleDateString(locale, { month: "short", day: "numeric" });

  const idle: ScannerActivityWidgetProps = {
    ...EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS,
    status: "ready",
    logo,
    title: t("widgets.scanner.title"),
    figure: new Intl.NumberFormat(locale).format(overview.scansToday),
    figureCaption: t("widgets.scanner.todayCaption"),
    detail: lastScanTime ? t("widgets.scanner.lastScan", { time: lastScanTime }) : "",
    weekLabel: t("widgets.scanner.week", {
      count: overview.scansThisWeek,
      formattedCount: formatCompactNumber(overview.scansThisWeek, locale),
    }),
    bars: hasScansThisWeek
      ? days.map((day, index) => ({ value: day.count, isLatest: index === days.length - 1 }))
      : [],
    alert: latestDeviceAlert
      ? t("widgets.scanner.alert", {
          title: latestDeviceAlert.title,
          time: formatClockTime(Date.parse(latestDeviceAlert.createdAt), locale),
        })
      : "",
    recentCardsLabel: t("widgets.scanner.justScanned"),
    recentCards,
  };

  if (activeLocks.length === 0) return [{ date: new Date(now), props: idle }];

  const [firstCollectionGuid, firstLock] = activeLocks[0];
  return [
    {
      date: new Date(now),
      props: {
        ...idle,
        url: MACHINES_WIDGET_URL,
        activityState: "scanning",
        ...(runs.length > 0
          ? {
              figure: new Intl.NumberFormat(locale).format(runCardCount),
              figureCaption: t("widgets.scanner.runCaption", { rate }),
            }
          : {}),
        headline: t("widgets.scanner.scanning", { count: activeLocks.length }),
        detail:
          activeLocks.length === 1
            ? `${firstLock.displayName} · ${collectionNames.get(firstCollectionGuid) ?? t("widgets.scanner.unknownCollection")}`
            : activeLocks.map(([, lock]) => lock.displayName).join(", "),
      },
    },
    {
      date: new Date(now + SCAN_LOCK_TTL_MS),
      props: { ...idle, activityState: "unknown", detail: t("widgets.scanner.openToRefresh") },
    },
  ];
}
