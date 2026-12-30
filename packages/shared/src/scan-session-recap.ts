import { cardColorSwatch } from "./card-swatches";
import { CARD_COLORLESS_FILTER_KEY } from "./constants/collection-cards.constant";
import {
  SCAN_SESSION_IDLE_GAP_MS,
  SCAN_SESSION_PACE_MIN_SCANS,
  SCAN_SESSION_TOP_CARDS_LIMIT,
  WRAPPED_PACE_FAST_CARDS_PER_HOUR,
  WRAPPED_PACE_MEDIUM_CARDS_PER_HOUR,
} from "./constants/scan-session-recap.constant";
import type {
  ScanSessionRecap,
  ScanSessionRecapEntry,
  ScanSessionTopCard,
  WrappedPace,
  WrappedSlide,
  WrappedSlideShare,
  WrappedSlideStats,
} from "./interfaces/scan-session-recap.interface";

const MS_PER_HOUR = 3_600_000;

export function cardsPerHour(scanCount: number, elapsedMs: number): number | null {
  return elapsedMs > 0 ? Math.round((scanCount / elapsedMs) * MS_PER_HOUR) : null;
}

export function wrappedPace(rate: number): WrappedPace {
  if (rate >= WRAPPED_PACE_FAST_CARDS_PER_HOUR) return "fast";
  return rate >= WRAPPED_PACE_MEDIUM_CARDS_PER_HOUR ? "medium" : "slow";
}

export function scanSessionActiveMs(scannedAts: readonly number[]): number {
  const ordered = [...scannedAts].sort((first, second) => first - second);
  return ordered.reduce(
    (total, scannedAt, index) =>
      index === 0 ? 0 : total + Math.min(scannedAt - ordered[index - 1], SCAN_SESSION_IDLE_GAP_MS),
    0,
  );
}

function countBy<TItem>(items: readonly TItem[], keysOf: (item: TItem) => string[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const key of keysOf(item)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].sort((first, second) => second[1] - first[1]);
}

export function summarizeScanSessionRecap<TEntry extends ScanSessionRecapEntry>(
  entries: readonly TEntry[],
  priceOf: (entry: TEntry) => number | null,
  describeRarity: (rarity: string) => Pick<WrappedSlideShare, "label" | "bg">,
  gameKey?: string | null,
): ScanSessionRecap {
  const keptEntries = entries.filter((entry) => entry.saveState !== "removed");
  const matched = keptEntries.flatMap((entry, scanIndex) =>
    entry.card ? [{ card: entry.card, price: priceOf(entry), scanIndex }] : [],
  );
  const priced = matched.filter((scan): scan is ScanSessionTopCard => scan.price !== null);
  const topCards = [...priced]
    .sort((first, second) => second.price - first.price)
    .slice(0, SCAN_SESSION_TOP_CARDS_LIMIT);
  const totalValue = priced.reduce((total, { price }) => total + price, 0);
  const activeMs = scanSessionActiveMs(keptEntries.map((entry) => entry.scannedAt));
  const cards = matched.map(({ card }) => card);
  return {
    scanCount: keptEntries.length,
    unmatchedCount: keptEntries.length - matched.length,
    activeMs,
    cardsPerHour:
      keptEntries.length >= SCAN_SESSION_PACE_MIN_SCANS ? cardsPerHour(keptEntries.length - 1, activeMs) : null,
    topCards,
    stats:
      cards.length === 0
        ? null
        : {
            totalCount: cards.length,
            uniqueCount: new Set(cards.map((card) => card.name)).size,
            totalValue,
            avgValue: priced.length > 0 ? totalValue / priced.length : 0,
            hasPricing: priced.length > 0,
            mostValuable: topCards[0] ? { name: topCards[0].card.name, price: topCards[0].price } : null,
            sets: countBy(cards, (card) => (card.setName || card.set ? [card.setName || card.set.toUpperCase()] : [])).map(
              ([name, count]) => ({ name, count }),
            ),
            rarities: countBy(cards, (card) => (card.rarity ? [card.rarity] : [])).map(([key, count]) => ({
              key,
              count,
              ...describeRarity(key),
            })),
            colors: countBy(cards, (card) => card.colorIdentity ?? []).map(([key, count]) => {
              const { label, hex } = cardColorSwatch(key, gameKey);
              return { key, label, bg: hex, count };
            }),
          },
  };
}

export function wrappedSlideCountTarget(slide: WrappedSlide): number {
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

export function hasWrappedStory(slides: readonly WrappedSlide[]): boolean {
  return slides.some((slide) => slide.type !== "outro");
}

export function buildWrappedSlides(
  stats: WrappedSlideStats | null,
  elapsedMs: number,
  sessionScanCount: number,
  wrappedEnabled = true,
): WrappedSlide[] {
  if (!wrappedEnabled) return [{ key: "outro", type: "outro" }];

  const slides: WrappedSlide[] = [{ key: "intro", type: "intro" }];
  if (!stats) {
    slides.push({ key: "outro", type: "outro" });
    return slides;
  }

  slides.push({ key: "total", type: "total", count: stats.totalCount });
  slides.push({
    key: "unique",
    type: "unique",
    uniqueCount: stats.uniqueCount,
    totalCount: stats.totalCount,
  });

  const topSet = stats.sets[0];
  if (topSet) slides.push({ key: "set", type: "set", name: topSet.name, count: topSet.count });

  if (stats.rarities.length > 0) {
    slides.push({ key: "rarity", type: "rarity", rarities: stats.rarities, total: stats.totalCount });
  }

  const topColor = stats.colors.find((color) => color.key !== CARD_COLORLESS_FILTER_KEY);
  if (topColor) {
    slides.push({
      key: "color",
      type: "color",
      label: topColor.label,
      bg: topColor.bg,
      count: topColor.count,
      total: stats.totalCount,
    });
  }

  if (stats.mostValuable) {
    slides.push({
      key: "mvp",
      type: "mvp",
      name: stats.mostValuable.name,
      price: stats.mostValuable.price,
    });
  }

  if (stats.hasPricing) {
    slides.push({ key: "value", type: "value", totalValue: stats.totalValue, avgValue: stats.avgValue });
  }

  slides.push({
    key: "speed",
    type: "speed",
    cardsPerHour: cardsPerHour(sessionScanCount, elapsedMs),
    elapsedMs,
  });
  slides.push({ key: "outro", type: "outro" });
  return slides;
}
