import { DEFAULT_CARD_CONDITION } from "./constants/card-condition.constant";
import {
  CARD_PRICE_AT_SCAN_KEYS,
  DEFAULT_PRICE_SOURCE,
  ORG_PRICE_SOURCES,
  PRICE_SOURCE_FIELDS,
  PRICE_SOURCES_WITHOUT_STAMP_PRICES,
} from "./constants/price-source.constant";
import {
  PRICE_SOURCE_DEFINITIONS,
  PRICE_SOURCES_KNOWN_TO_APPS_WITHOUT_SOURCE_LIST,
} from "./constants/price-source-definitions.constant";
import type { FeatureFlagKey } from "./interfaces/feature-flags.interface";
import { FOIL_FINISH_LABEL } from "./constants/card-export.constant";
import { conditionFactor } from "./card-condition";
import type {
  CardFinish,
  CardFinishPrices,
  CardFoilTypeCoverage,
  CardPricesAtScan,
  CardStampPrices,
  PlayingCard,
  PlayingCardCardKingdomPrice,
  PlayingCardPriceRange,
} from "./interfaces/card.interface";
import type {
  CardCondition,
  ConditionMultipliers,
} from "./interfaces/card-condition.interface";
import type {
  CardRegularAndFoilPrices,
  PriceChangeSinceScan,
  PriceSource,
  PriceSourceFields,
  TcgplayerHeadlinePrices,
} from "./interfaces/price-source.interface";
import { correctedScanFoilType } from "./foil-detection";

export function isOrgPriceSource(value: unknown): value is PriceSource {
  return ORG_PRICE_SOURCES.includes(value as PriceSource);
}

export function toOrgPriceSource(value: unknown): PriceSource {
  return isOrgPriceSource(value) ? value : DEFAULT_PRICE_SOURCE;
}

export function isPriceSource(value: unknown): value is PriceSource {
  return typeof value === "string" && Object.hasOwn(PRICE_SOURCE_DEFINITIONS, value);
}

export function priceSourceName(source: PriceSource): string {
  return PRICE_SOURCE_DEFINITIONS[source].name;
}

export function priceSourceFields(source: string | null | undefined): PriceSourceFields {
  return PRICE_SOURCE_FIELDS[isPriceSource(source) ? source : DEFAULT_PRICE_SOURCE];
}

export function isPriceSourceReleased(
  source: PriceSource,
  isFeatureEnabled: (key: FeatureFlagKey) => boolean,
): boolean {
  const { releaseFlag } = PRICE_SOURCE_DEFINITIONS[source];
  return releaseFlag === null || isFeatureEnabled(releaseFlag);
}

export function selectableOrgPriceSources(
  isFeatureEnabled: (key: FeatureFlagKey) => boolean,
  selectedSource: PriceSource | null | undefined,
): PriceSource[] {
  return ORG_PRICE_SOURCES.filter(
    (source) => source === selectedSource || isPriceSourceReleased(source, isFeatureEnabled),
  );
}

export function knownPriceSourcesFromHeader(header: string | null | undefined): PriceSource[] {
  if (!header) return [...PRICE_SOURCES_KNOWN_TO_APPS_WITHOUT_SOURCE_LIST];
  return header.split(",").map((source) => source.trim()).filter(isPriceSource);
}

export function priceSourceForApp(source: PriceSource, knownSources: readonly PriceSource[]): PriceSource {
  let shown: PriceSource | null = source;
  while (shown && !knownSources.includes(shown)) {
    shown = PRICE_SOURCE_DEFINITIONS[shown].fallbackForOlderApps;
  }
  return shown ?? DEFAULT_PRICE_SOURCE;
}

export function toCardFinish(finish: boolean | CardFinish | null | undefined): CardFinish {
  return typeof finish === "object" && finish !== null ? finish : { isFoil: !!finish };
}

function stampPricesFor(
  card: Partial<Pick<PlayingCard, "stampPrices">>,
  stamp: string | null | undefined,
): CardStampPrices | null {
  return stamp ? (card.stampPrices?.[stamp] ?? null) : null;
}

function specifiedFoilTypeOf(foilType: string | null | undefined): string | null {
  const name = foilType?.trim();
  return !name || name.toLowerCase() === FOIL_FINISH_LABEL.toLowerCase() ? null : name;
}

export function mainPriceAppliesToFinish(
  card: CardFoilTypeCoverage,
  finish: boolean | CardFinish | null | undefined,
): boolean {
  const { isFoil, foilType, stamp } = toCardFinish(finish);
  if (stamp) return false;
  if (!isFoil) return true;
  const specifiedFoilType = specifiedFoilTypeOf(foilType);
  return specifiedFoilType
    ? !!card.mainFoilTypes?.includes(specifiedFoilType)
    : !card.hasSeveralFoilTypes;
}

function finishPricesOf(
  card: Partial<Pick<PlayingCard, "finishPrices">>,
  { isFoil, foilType, stamp }: CardFinish,
): CardFinishPrices | undefined {
  const foilTypeName = isFoil && !stamp ? foilType?.trim() : null;
  return foilTypeName ? card.finishPrices?.[foilTypeName] : undefined;
}

export function tcgplayerConditionPriceFor(
  card: Partial<
    Pick<
      PlayingCard,
      | "priceByCondition"
      | "priceFoilByCondition"
      | "finishPrices"
      | "stampPrices"
      | "mainFoilTypes"
      | "hasSeveralFoilTypes"
    >
  >,
  finish: boolean | CardFinish | null | undefined,
  condition: CardCondition | null | undefined,
): number | null {
  if (!condition || condition === DEFAULT_CARD_CONDITION) return null;
  const cardFinish = toCardFinish(finish);
  if (cardFinish.stamp) {
    const stampPrices = stampPricesFor(card, cardFinish.stamp);
    const conditionPrices = cardFinish.isFoil
      ? stampPrices?.priceFoilByCondition
      : stampPrices?.priceByCondition;
    return conditionPrices?.[condition] ?? null;
  }
  const finishPrices = finishPricesOf(card, cardFinish);
  if (finishPrices?.priceFoil != null) {
    return finishPrices.priceFoilByCondition?.[condition] ?? null;
  }
  if (!mainPriceAppliesToFinish(card, cardFinish)) return null;
  const conditionPrices = cardFinish.isFoil ? card.priceFoilByCondition : card.priceByCondition;
  return conditionPrices?.[condition] ?? null;
}

export function cardReferencePricesFor(
  card: PlayingCard,
  foilType: string | null | undefined,
  source: PriceSource,
  stamp?: string | null,
): CardRegularAndFoilPrices {
  return {
    regular: cardPriceFor(card, { isFoil: false, stamp }, source),
    foil:
      foilType || stamp
        ? cardPriceFor(card, { isFoil: true, foilType, stamp }, source)
        : (card[PRICE_SOURCE_FIELDS[source].priceFoil] ?? null),
  };
}

function isRangeLowestListing(range: PlayingCardPriceRange | null | undefined): boolean {
  return !!range && range.market == null && range.low != null;
}

function isTcgplayerLowestListing(card: PlayingCard, finish: CardFinish): boolean {
  if (finish.stamp) {
    const stampPrices = stampPricesFor(card, finish.stamp);
    return !!(finish.isFoil ? stampPrices?.isLowestListingFoil : stampPrices?.isLowestListing);
  }
  const finishPrices = finishPricesOf(card, finish);
  if (finishPrices?.priceFoil != null) return !!finishPrices.isLowestListingFoil;
  return isRangeLowestListing(finish.isFoil ? card.priceRangeFoil : card.priceRange);
}

export function tcgplayerHeadlinePrices(
  card: PlayingCard,
  foilType: string | null | undefined,
  condition: CardCondition | null | undefined,
  stamp?: string | null,
): TcgplayerHeadlinePrices {
  const conditionPrice = tcgplayerConditionPriceFor(
    card,
    { isFoil: false, stamp },
    condition,
  );
  const conditionFoilPrice = tcgplayerConditionPriceFor(
    card,
    { isFoil: true, foilType, stamp },
    condition,
  );
  const reference = cardReferencePricesFor(card, foilType, "tcgplayer", stamp);
  return {
    price: conditionPrice ?? reference.regular,
    foilPrice: conditionFoilPrice ?? reference.foil,
    priceAtScan:
      conditionPrice == null && !stamp ? (card.pricesAtScan?.price ?? null) : null,
    foilPriceAtScan:
      conditionFoilPrice == null && mainPriceAppliesToFinish(card, { isFoil: true, foilType, stamp })
        ? (card.pricesAtScan?.priceFoil ?? null)
        : null,
    isConditionPrice: conditionPrice != null || conditionFoilPrice != null,
    isLowestListing:
      conditionPrice == null &&
      reference.regular != null &&
      isTcgplayerLowestListing(card, { isFoil: false, stamp }),
    isFoilLowestListing:
      conditionFoilPrice == null &&
      reference.foil != null &&
      isTcgplayerLowestListing(card, { isFoil: true, foilType, stamp }),
  };
}

export function cardPriceFor(
  card: CardPricesAtScan &
    Partial<
      Pick<
        PlayingCard,
        | "finishPrices"
        | "priceByCondition"
        | "priceFoilByCondition"
        | "stampPrices"
        | "mainFoilTypes"
        | "hasSeveralFoilTypes"
      >
    >,
  finish: boolean | CardFinish | null | undefined,
  source: PriceSource,
  condition?: CardCondition | null,
  multipliers?: ConditionMultipliers,
): number | null {
  if (source === "tcgplayer") {
    const conditionPrice = tcgplayerConditionPriceFor(card, finish, condition);
    if (conditionPrice != null) return conditionPrice;
  }
  const price = exactFinishPrice(card, toCardFinish(finish), source);
  return price == null ? null : price * conditionFactor(condition, multipliers);
}

function exactFinishPrice(
  card: Parameters<typeof cardPriceFor>[0],
  finish: CardFinish,
  source: PriceSource,
): number | null {
  const fields = PRICE_SOURCE_FIELDS[source];
  if (finish.stamp) {
    if (PRICE_SOURCES_WITHOUT_STAMP_PRICES.includes(source)) return null;
    const stampPrices: CardPricesAtScan | null = stampPricesFor(card, finish.stamp);
    return stampPrices?.[finish.isFoil ? fields.priceFoil : fields.price] ?? null;
  }
  const finishPrice = finishPricesOf(card, finish)?.[fields.priceFoil];
  if (finishPrice != null) return finishPrice;
  if (!mainPriceAppliesToFinish(card, finish)) return null;
  return card[finish.isFoil ? fields.priceFoil : fields.price] ?? null;
}

export function cardKingdomPriceRecordFor(
  card: CardFoilTypeCoverage & Partial<Pick<PlayingCard, "cardKingdomPrice" | "cardKingdomPriceFoil">>,
  finish: boolean | CardFinish | null | undefined,
): PlayingCardCardKingdomPrice | null {
  if (!mainPriceAppliesToFinish(card, finish)) return null;
  return (toCardFinish(finish).isFoil ? card.cardKingdomPriceFoil : card.cardKingdomPrice) ?? null;
}

export function cardFinishPricesFor(
  card: PlayingCard,
  source: PriceSource,
  condition?: CardCondition | null,
  multipliers?: ConditionMultipliers,
): CardRegularAndFoilPrices {
  const foilType = card.hasNoFoilPrinting
    ? null
    : correctedScanFoilType(card, { isFoil: true }, card.gameKey);
  const foil =
    foilType === null
      ? null
      : cardPriceFor(card, { isFoil: true, foilType }, source, condition, multipliers);
  return {
    regular: card.foilOnlyFoilType ? null : cardPriceFor(card, false, source, condition, multipliers),
    foil,
  };
}

export function cardPriceAtScanFor(
  card: PlayingCard,
  finish: boolean | CardFinish | null | undefined,
  source: PriceSource,
  condition?: CardCondition | null,
  multipliers?: ConditionMultipliers,
): number | null {
  return card.pricesAtScan
    ? cardPriceFor(
        {
          ...card.pricesAtScan,
          mainFoilTypes: card.mainFoilTypes,
          hasSeveralFoilTypes: card.hasSeveralFoilTypes,
        },
        finish,
        source,
        condition,
        multipliers,
      )
    : null;
}

export const MISSING_PRICE_TEXT = "–";

export function formatPrice(value: number, source: PriceSource): string {
  return formatPriceInCurrency(value, priceSourceFields(source).currency);
}

export function formatPriceInCurrency(value: number, currency: string): string {
  const symbol =
    Object.values(PRICE_SOURCE_FIELDS).find((fields) => fields.currency === currency)
      ?.symbol ?? "";
  return `${symbol}${value.toFixed(2)} ${currency}`;
}

export function cardPricesAtScan(savedCard: PlayingCard): CardPricesAtScan {
  const pricesAtScan: CardPricesAtScan = {};
  for (const key of CARD_PRICE_AT_SCAN_KEYS) {
    const value = savedCard[key];
    if (typeof value === "number") pricesAtScan[key] = value;
  }
  return pricesAtScan;
}

export function priceChangeSinceScan(
  priceAtScan: number | null | undefined,
  currentPrice: number | null | undefined,
): PriceChangeSinceScan | null {
  if (priceAtScan == null || currentPrice == null || priceAtScan <= 0) {
    return null;
  }
  const differenceInCents =
    Math.round(currentPrice * 100) - Math.round(priceAtScan * 100);
  if (differenceInCents === 0) return null;
  const direction = differenceInCents > 0 ? "up" : "down";
  const percent = Math.round(
    (Math.abs(currentPrice - priceAtScan) / priceAtScan) * 100,
  );
  return {
    percentLabel: `${direction === "up" ? "+" : "-"}${percent}%`,
    direction,
  };
}
