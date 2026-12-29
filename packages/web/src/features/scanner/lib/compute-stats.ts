import { colorSwatch, raritySwatch } from "@/lib/card-swatches";
import type { CardFacetAggregate, CardFacetStats, ScanStats } from "@/lib/interfaces/scanner";
import {
  type CardStatsAggregate,
  rarityLabel,
  sortRarities,
} from "@magic-vault/shared";

export function toCardFacetStats(
  aggregate: CardFacetAggregate,
  gameKey?: string | null,
): CardFacetStats {
  return {
    rarities: sortRarities(
      aggregate.rarities.map(({ key, count }) => {
        const { bg, textClass } = raritySwatch(key, gameKey);
        return {
          key,
          label: rarityLabel(key),
          bg,
          textClass,
          count,
        };
      }),
    ),
    colors: [...aggregate.colors]
      .sort((a, b) => b.count - a.count)
      .map(({ key, count }) => ({ key, ...colorSwatch(key, gameKey), count })),
    foilTypes: [...aggregate.foilTypes]
      .sort((a, b) => b.count - a.count)
      .map(({ key, count }) => ({ key, label: key, count })),
    conditions: aggregate.conditions ?? [],
    cardmarketConditions: aggregate.cardmarketConditions ?? [],
    languages: [...(aggregate.languages ?? [])].sort((a, b) => b.count - a.count),
    foilCount: aggregate.foilCount ?? 0,
    nonFoilCount: aggregate.nonFoilCount ?? 0,
  };
}

export function toScanStats(
  aggregate: CardStatsAggregate,
  gameKey?: string | null,
): ScanStats | null {
  if (aggregate.totalCount === 0) return null;

  return {
    totalCount: aggregate.totalCount,
    uniqueCount: aggregate.uniqueCount,
    totalValue: aggregate.totalValue,
    avgValue:
      aggregate.priceableCount > 0
        ? aggregate.totalValue / aggregate.priceableCount
        : 0,
    hasPricing: aggregate.priceableCount > 0,
    mostValuable: aggregate.mostValuable,
    sets: [...aggregate.sets].sort(
      (a, b) => b.value - a.value || b.count - a.count,
    ),
    ...toCardFacetStats(aggregate, gameKey),
  };
}

export function toDisplayStats(
  all: CardStatsAggregate,
  visible: CardStatsAggregate,
  gameKey?: string | null,
): ScanStats | null {
  const allStats = toScanStats(all, gameKey);
  if (!allStats) return null;

  const visibleStats = toScanStats(visible, gameKey);

  return {
    totalCount: visibleStats?.totalCount ?? 0,
    uniqueCount: visibleStats?.uniqueCount ?? 0,
    totalValue: visibleStats?.totalValue ?? 0,
    avgValue: visibleStats?.avgValue ?? 0,
    hasPricing: visibleStats?.hasPricing ?? false,
    mostValuable: visibleStats?.mostValuable ?? null,
    sets: allStats.sets,
    rarities: allStats.rarities,
    colors: allStats.colors,
    foilTypes: allStats.foilTypes,
    conditions: allStats.conditions,
    cardmarketConditions: allStats.cardmarketConditions,
    languages: allStats.languages,
    foilCount: allStats.foilCount,
    nonFoilCount: allStats.nonFoilCount,
  };
}
