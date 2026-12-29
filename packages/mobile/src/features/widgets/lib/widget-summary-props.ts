import {
  formatCompactNumber,
  formatFiveDigitCount,
  valueChangeOf,
  type OrgOverviewCard,
  type WidgetCollectionSummary,
  type WidgetValuePoint,
  type WidgetValueTrend,
} from "@magic-vault/shared";
import { allTopCardsOf, mostValuableCardsOf, priceMoversOf, showcaseCardOf, toWidgetCard } from "@/features/widgets/lib/widget-cards";
import {
  EMPTY_SCAN_TOTAL_WIDGET_PROPS,
  EMPTY_WIDGET_CHANGE,
  HOME_WIDGET_URL,
  WIDGET_ALL_COLLECTIONS_SCOPE,
  WIDGET_CHART_BASELINE,
  WIDGET_ONE_DAY_MS,
  WIDGET_PRICE_MOVERS_LIMIT,
  WIDGET_TOP_COLLECTION_SCOPE,
  WIDGET_VALUE_CARDS_LIMIT,
} from "@/lib/constants/widgets";
import type {
  CardReviewWidgetProps,
  CollectionValueWidgetProps,
  CollectionValueWidgetScope,
  ScanTotalWidgetProps,
  WidgetCardListProps,
  WidgetCardListScope,
  WidgetChange,
  WidgetCollectionOptions,
  WidgetSummaryPropsOptions,
} from "@/lib/interfaces/widgets";

function collectionUrl(collectionGuid: string): string {
  return `mault:///collection/${collectionGuid}`;
}

function scopeEntries<T>(
  { summary }: WidgetSummaryPropsOptions,
  allScope: T,
  buildCollection: (collection: WidgetCollectionSummary) => T,
): Record<string, T> {
  return {
    [WIDGET_ALL_COLLECTIONS_SCOPE]: allScope,
    ...Object.fromEntries(summary.collections.map((collection) => [collection.guid, buildCollection(collection)])),
  };
}

function changeSince(
  totalValue: number,
  previousValue: number | null,
  label: string,
  { formatCompactPrice, locale }: WidgetSummaryPropsOptions,
): WidgetChange {
  const change = valueChangeOf({ totalValue, previousValue }, formatCompactPrice, locale);
  return change
    ? { direction: change.direction, percent: change.percent, amount: change.change, label }
    : EMPTY_WIDGET_CHANGE;
}

function previousDayLabel(previousDay: string | null, { t, locale, now }: WidgetSummaryPropsOptions): string {
  if (!previousDay) return "";
  const yesterday = new Date(now - WIDGET_ONE_DAY_MS).toISOString().slice(0, 10);
  if (previousDay === yesterday) return t("widgets.value.sinceYesterday");
  const date = new Date(`${previousDay}T00:00:00Z`).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return t("widgets.value.sinceDay", { date });
}

function periodChangeOf(
  totalValue: number,
  history: WidgetValuePoint[],
  options: WidgetSummaryPropsOptions,
): WidgetChange {
  const first = history[0];
  const last = history[history.length - 1];
  if (!first || !last || first === last) return EMPTY_WIDGET_CHANGE;
  const dayCount = Math.round((Date.parse(last.day) - Date.parse(first.day)) / WIDGET_ONE_DAY_MS);
  return changeSince(totalValue, first.totalValue, options.t("widgets.value.inDays", { count: dayCount }), options);
}

function chartValuesOf(history: WidgetValuePoint[]): number[] {
  if (history.length < 2) return [];
  const values = history.map((point) => point.totalValue);
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  return values.map((value) =>
    range > 0 ? WIDGET_CHART_BASELINE + ((value - min) / range) * (1 - WIDGET_CHART_BASELINE) : 0.5,
  );
}

function valueScope(
  scope: Pick<CollectionValueWidgetScope, "title" | "url">,
  trend: WidgetValueTrend,
  history: WidgetValuePoint[],
  cards: OrgOverviewCard[],
  options: WidgetSummaryPropsOptions,
): CollectionValueWidgetScope {
  const { t, locale, formatPrice, formatCompactPrice } = options;
  const dayChange = changeSince(trend.totalValue, trend.previousValue, previousDayLabel(trend.previousDay, options), options);
  const periodChange = periodChangeOf(trend.totalValue, history, options);
  const hasDayChange = dayChange.direction === "up" || dayChange.direction === "down";
  const change = hasDayChange || periodChange.direction === "none" ? dayChange : periodChange;
  const movers = priceMoversOf(cards);
  const shownCards = movers.length > 0 ? movers : mostValuableCardsOf(cards);
  return {
    ...scope,
    badge: "",
    totalValue: formatCompactPrice(trend.totalValue),
    cardCount: t("widgets.value.cardCount", {
      count: trend.cardCount,
      formattedCount: formatCompactNumber(trend.cardCount, locale),
    }),
    chartValues: chartValuesOf(history),
    change,
    periodChange: change === periodChange ? EMPTY_WIDGET_CHANGE : periodChange,
    cardsLabel: t(movers.length > 0 ? "widgets.movers.title" : "widgets.movers.mostValuable"),
    cards: shownCards.slice(0, WIDGET_VALUE_CARDS_LIMIT).map((card) => toWidgetCard(card, options)),
    accessibilityText: [
      scope.title,
      formatPrice(trend.totalValue),
      change.direction === "none"
        ? ""
        : `${t(`widgets.value.direction.${change.direction}`, { change: change.amount, percent: change.percent })} ${change.label}`,
    ]
      .filter(Boolean)
      .join(", "),
  };
}

function scopeCardsOf(collection: WidgetCollectionSummary): OrgOverviewCard[] {
  return [...collection.cardsOfTheDay, ...collection.topCards];
}

function allScopeCardsOf({ summary }: WidgetSummaryPropsOptions): OrgOverviewCard[] {
  return [...summary.all.cardsOfTheDay, ...summary.collections.flatMap(scopeCardsOf)];
}

export function buildCollectionValueWidgetProps(options: WidgetSummaryPropsOptions): CollectionValueWidgetProps {
  const { t, logo, summary } = options;
  const collectionScope = (collection: WidgetCollectionSummary) =>
    valueScope(
      { title: collection.name, url: collectionUrl(collection.guid) },
      collection,
      collection.valueHistory ?? [],
      scopeCardsOf(collection),
      options,
    );
  const bestCollection = [...summary.collections].sort((first, second) => second.totalValue - first.totalValue)[0];
  return {
    kind: "collectionValue",
    status: "ready",
    logo,
    url: HOME_WIDGET_URL,
    title: t("widgets.collectionValueTitle"),
    message: "",
    scopes: {
      ...scopeEntries(
        options,
        valueScope(
          { title: t("widgets.allCollections"), url: HOME_WIDGET_URL },
          summary.all,
          summary.all.valueHistory,
          allScopeCardsOf(options),
          options,
        ),
        collectionScope,
      ),
      ...(bestCollection
        ? {
            [WIDGET_TOP_COLLECTION_SCOPE]: {
              ...collectionScope(bestCollection),
              badge: t("widgets.value.bestPerforming"),
            },
          }
        : {}),
    },
  };
}

export function buildPriceMoversWidgetProps(options: WidgetSummaryPropsOptions): WidgetCardListProps {
  const { t, logo } = options;
  const moversScope = (title: string, url: string, cards: OrgOverviewCard[]): WidgetCardListScope => {
    const movers = priceMoversOf(cards);
    const moverScanIds = new Set(movers.map((card) => card.scanId));
    const otherCards = mostValuableCardsOf(cards).filter((card) => !moverScanIds.has(card.scanId));
    return {
      title: movers.length > 0 ? title : t("widgets.movers.mostValuable"),
      url,
      cards: [...movers, ...otherCards].slice(0, WIDGET_PRICE_MOVERS_LIMIT).map((card) => toWidgetCard(card, options)),
    };
  };
  return {
    kind: "priceMovers",
    status: "ready",
    logo,
    url: HOME_WIDGET_URL,
    title: t("widgets.movers.title"),
    message: "",
    emptyMessage: t("widgets.movers.empty"),
    scopes: scopeEntries(
      options,
      moversScope(t("widgets.allCollections"), HOME_WIDGET_URL, allScopeCardsOf(options)),
      (collection) => moversScope(collection.name, collectionUrl(collection.guid), scopeCardsOf(collection)),
    ),
  };
}

export function buildShowcaseWidgetProps(options: WidgetSummaryPropsOptions): WidgetCardListProps {
  const { t, logo, now, summary } = options;
  const showcaseScope = (
    title: string,
    url: string,
    topCards: OrgOverviewCard[],
    fallbackCards: OrgOverviewCard[],
  ): WidgetCardListScope => {
    const card = showcaseCardOf(topCards, fallbackCards, now);
    return { title, url, cards: card ? [toWidgetCard(card, options, { includesLargeImage: true })] : [] };
  };
  return {
    kind: "showcase",
    status: "ready",
    logo,
    url: HOME_WIDGET_URL,
    title: t("widgets.showcase.title"),
    message: "",
    emptyMessage: t("widgets.showcase.empty"),
    scopes: scopeEntries(
      options,
      showcaseScope(t("widgets.allCollections"), HOME_WIDGET_URL, allTopCardsOf(summary), summary.all.cardsOfTheDay),
      (collection) =>
        showcaseScope(collection.name, collectionUrl(collection.guid), collection.topCards, collection.cardsOfTheDay),
    ),
  };
}

export function buildCardReviewWidgetProps(options: WidgetSummaryPropsOptions): CardReviewWidgetProps {
  const { t, logo, summary, pendingAcceptedScanIds } = options;
  const cards = summary.review.cards
    .filter((card) => !pendingAcceptedScanIds.has(card.scanId))
    .map((card) =>
      toWidgetCard(card, options, {
        detail: [card.card.setName, card.collectionName].filter(Boolean).join(" · "),
        opensReview: true,
      }),
    );
  const firstCard = cards[0];
  return {
    kind: "review",
    status: "ready",
    logo,
    url: firstCard ? `mault:///review-grid?guid=${firstCard.collectionGuid}` : HOME_WIDGET_URL,
    title: t("widgets.review.title"),
    message: "",
    needsReviewCount: Math.max(0, summary.review.needsReviewCount - pendingAcceptedScanIds.size),
    cards,
    queue: cards.map((card) => card.scanId),
    acceptedScanIds: [],
    countCaption: t("widgets.review.countCaption"),
    acceptLabel: t("widgets.review.accept"),
    laterLabel: t("widgets.review.later"),
    doneTitle: t("widgets.review.doneTitle"),
    doneMessage: t("widgets.review.doneMessage"),
    moreInAppMessage: t("widgets.review.moreInApp"),
  };
}

export function buildScanTotalWidgetProps({ t, locale, logo, summary }: WidgetSummaryPropsOptions): ScanTotalWidgetProps {
  const count = summary.scansAllTime;
  const figure = formatFiveDigitCount(count, locale);
  return {
    ...EMPTY_SCAN_TOTAL_WIDGET_PROPS,
    status: "ready",
    logo,
    title: t("widgets.scanTotal.title"),
    figure,
    caption: t("widgets.scanTotal.caption"),
    inlineText: t("widgets.scanTotal.count", { count, formattedCount: figure }),
    accessibilityText: t("widgets.scanTotal.count", {
      count,
      formattedCount: new Intl.NumberFormat(locale).format(count),
    }),
  };
}

export function buildWidgetCollectionOptions({ t, summary }: WidgetSummaryPropsOptions): WidgetCollectionOptions {
  const allCollections = { name: t("widgets.allCollections"), value: WIDGET_ALL_COLLECTIONS_SCOPE };
  const collections = summary.collections.map((collection) => ({ name: collection.name, value: collection.guid }));
  return {
    collectionValue: [
      allCollections,
      ...(collections.length > 0 ? [{ name: t("widgets.value.bestPerforming"), value: WIDGET_TOP_COLLECTION_SCOPE }] : []),
      ...collections,
    ],
    other: [allCollections, ...collections],
  };
}
