import {
  cardPriceChangeInLatestUpdateOf,
  VALUE_CHANGE_EPSILON,
  type OrgOverviewCard,
  type WidgetSummary,
} from "@magic-vault/shared";
import {
  WIDGET_ONE_DAY_MS,
  WIDGET_PRICE_MOVERS_LIMIT,
  WIDGET_RECENT_CARDS_LIMIT,
} from "@/lib/constants/widgets";
import type { WidgetCard, WidgetCardFormatOptions, WidgetCardOptions, WidgetImageUrlsOptions } from "@/lib/interfaces/widgets";
import { absoluteUrl } from "@/lib/url";

function widgetCardImageUrl({ card }: OrgOverviewCard): string | null {
  return absoluteUrl(card.image?.small ?? card.image?.normal);
}

function widgetLargeCardImageUrl({ card }: OrgOverviewCard): string | null {
  return absoluteUrl(card.image?.normal ?? card.image?.small);
}

function cardDetailUrl(card: OrgOverviewCard, opensReview: boolean): string {
  const params = new URLSearchParams({ guid: card.collectionGuid });
  if (opensReview) params.set("review", "1");
  return `mault:///card/${card.scanId}?${params.toString()}`;
}

function changeSinceScanOf(card: OrgOverviewCard, { t, formatPrice }: WidgetCardFormatOptions): string {
  const difference = card.priceChangeSinceScan;
  if (difference == null || Math.abs(difference) <= VALUE_CHANGE_EPSILON) return "";
  const amount = `${difference > 0 ? "+" : "-"}${formatPrice(Math.abs(difference))}`;
  return t("widgets.showcase.sinceScan", { amount });
}

function withoutRepeatedCards(cards: OrgOverviewCard[]): OrgOverviewCard[] {
  const seen = new Set<string>();
  return cards.filter(({ card, isFoil }) => {
    const key = `${card.id}:${isFoil}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function hasPriceMove(card: OrgOverviewCard): boolean {
  return card.priceChangeInLatestUpdate != null && Math.abs(card.priceChangeInLatestUpdate) > VALUE_CHANGE_EPSILON;
}

export function priceMoversOf(cards: OrgOverviewCard[]): OrgOverviewCard[] {
  return withoutRepeatedCards(cards)
    .filter(hasPriceMove)
    .sort(
      (first, second) =>
        Math.abs(second.priceChangeInLatestUpdate ?? 0) - Math.abs(first.priceChangeInLatestUpdate ?? 0),
    )
    .slice(0, WIDGET_PRICE_MOVERS_LIMIT);
}

export function mostValuableCardsOf(cards: OrgOverviewCard[]): OrgOverviewCard[] {
  return withoutRepeatedCards(cards)
    .filter((card) => card.price != null)
    .sort((first, second) => (second.price ?? 0) - (first.price ?? 0));
}

export function showcaseCardOf(topCards: OrgOverviewCard[], fallbackCards: OrgOverviewCard[], now: number): OrgOverviewCard | undefined {
  const mostValuable = mostValuableCardsOf(topCards);
  const candidates = mostValuable.length > 0 ? mostValuable : fallbackCards;
  return candidates[Math.floor(now / WIDGET_ONE_DAY_MS) % candidates.length];
}

export function allTopCardsOf(summary: WidgetSummary): OrgOverviewCard[] {
  return summary.collections.flatMap((collection) => collection.topCards);
}

export function widgetImageUrls({ summary, recentCards, now }: WidgetImageUrlsOptions): string[] {
  const cards = [
    ...summary.all.cardsOfTheDay,
    ...summary.review.cards,
    ...summary.collections.flatMap((collection) => [...collection.topCards, ...collection.cardsOfTheDay]),
    ...recentCards.slice(0, WIDGET_RECENT_CARDS_LIMIT),
  ];
  const showcaseCards = [
    showcaseCardOf(allTopCardsOf(summary), summary.all.cardsOfTheDay, now),
    ...summary.collections.map((collection) => showcaseCardOf(collection.topCards, collection.cardsOfTheDay, now)),
  ];
  return [
    ...cards.flatMap((card) => widgetCardImageUrl(card) ?? []),
    ...showcaseCards.flatMap((card) => (card ? (widgetLargeCardImageUrl(card) ?? []) : [])),
  ];
}

export function toWidgetCard(
  card: OrgOverviewCard,
  options: WidgetCardFormatOptions,
  { detail = card.card.setName, opensReview = false, includesLargeImage = false }: WidgetCardOptions = {},
): WidgetCard {
  const { t, locale, formatPrice, cardImageUris } = options;
  const imageUrl = widgetCardImageUrl(card);
  const largeImageUrl = includesLargeImage ? widgetLargeCardImageUrl(card) : null;
  const price = card.price == null ? "" : formatPrice(card.price);
  const priceChange = cardPriceChangeInLatestUpdateOf(card, formatPrice, locale);
  const changeSinceScan = changeSinceScanOf(card, options);
  return {
    scanId: card.scanId,
    collectionGuid: card.collectionGuid,
    name: card.card.name,
    detail,
    price,
    change: priceChange?.change ?? "",
    changeDirection: priceChange?.direction ?? "",
    changeSinceScan,
    imageUri: imageUrl ? (cardImageUris.get(imageUrl) ?? "") : "",
    largeImageUri: largeImageUrl ? (cardImageUris.get(largeImageUrl) ?? "") : "",
    url: cardDetailUrl(card, opensReview),
    accessibilityText: [
      card.card.name,
      detail,
      price,
      priceChange ? t(`widgets.cardChange.${priceChange.direction}`, { change: priceChange.change }) : "",
    ]
      .filter(Boolean)
      .join(", "),
  };
}
