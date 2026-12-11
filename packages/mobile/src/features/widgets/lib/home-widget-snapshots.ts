import {
  marketplaceByKey,
  TRADE_OFFER_TRAY_MESSAGE_KEYS,
  tradeOfferMessageValues,
  tradeOfferOfferKind,
  type MarketplacePriceUpdates,
} from "@magic-vault/shared";
import type { TFunction } from "i18next";
import { buildScannerActivityTimeline } from "@/features/widgets/lib/scanner-activity-timeline";
import {
  buildCardOfTheDayWidgetProps,
  buildCollectionValueWidgetProps,
  buildTopCardsWidgetProps,
  buildTotalCardsWidgetProps,
  buildWidgetCollectionOptions,
} from "@/features/widgets/lib/widget-summary-props";
import {
  EMPTY_CARD_LIST_WIDGET_PROPS,
  EMPTY_COLLECTION_VALUE_WIDGET_PROPS,
  EMPTY_NOTIFICATIONS_WIDGET_PROPS,
  EMPTY_PRICE_UPDATES_WIDGET_PROPS,
  EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS,
  EMPTY_TOTAL_CARDS_WIDGET_PROPS,
  NOTIFICATIONS_WIDGET_URL,
} from "@/lib/constants/widgets";
import type {
  PriceUpdatesWidgetProps,
  HomeWidgetSnapshots,
  HomeWidgetSnapshotsOptions,
  SignedOutHomeWidgetSnapshotsOptions,
  WidgetSummaryPropsOptions,
} from "@/lib/interfaces/widgets";

function buildPriceUpdatesWidgetProps(
  t: TFunction,
  priceUpdates: MarketplacePriceUpdates | null,
): PriceUpdatesWidgetProps {
  const title = t("widgets.priceUpdates.title");
  if (!priceUpdates) {
    return { ...EMPTY_PRICE_UPDATES_WIDGET_PROPS, title, message: t("widgets.priceUpdates.unavailable") };
  }
  const count = priceUpdates.totalUpdateCount;
  return {
    ...EMPTY_PRICE_UPDATES_WIDGET_PROPS,
    status: "ready",
    title,
    count,
    countLabel: count > 0 ? t("widgets.priceUpdates.count", { count }) : t("widgets.priceUpdates.allCurrent"),
    summary: priceUpdates.counts
      .map(({ marketplace, copyCount }) =>
        t("widgets.priceUpdates.marketplaceCount", {
          marketplace: marketplaceByKey(marketplace)?.name ?? marketplace,
          count: copyCount,
        }),
      )
      .join(" · "),
    hint: t("widgets.priceUpdates.hint"),
  };
}

export function buildSignedOutHomeWidgetSnapshots({ t, logo }: SignedOutHomeWidgetSnapshotsOptions): HomeWidgetSnapshots {
  const message = t("widgets.signedOut");
  return {
    collectionValue: {
      ...EMPTY_COLLECTION_VALUE_WIDGET_PROPS,
      status: "signed-out",
      logo,
      title: t("widgets.collectionValueTitle"),
      message,
    },
    totalCards: { ...EMPTY_TOTAL_CARDS_WIDGET_PROPS, status: "signed-out", logo, title: t("widgets.totalCards.title"), message },
    topCards: { ...EMPTY_CARD_LIST_WIDGET_PROPS, status: "signed-out", logo, title: t("widgets.topCards.title"), message },
    cardOfTheDay: {
      ...EMPTY_CARD_LIST_WIDGET_PROPS,
      status: "signed-out",
      logo,
      title: t("widgets.cardOfTheDay.title"),
      message,
    },
    notifications: { ...EMPTY_NOTIFICATIONS_WIDGET_PROPS, status: "signed-out", title: t("alerts.title"), message },
    priceUpdates: {
      ...EMPTY_PRICE_UPDATES_WIDGET_PROPS,
      status: "signed-out",
      title: t("widgets.priceUpdates.title"),
      message,
    },
    scannerActivity: [
      {
        date: new Date(),
        props: {
          ...EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS,
          status: "signed-out",
          title: t("widgets.scanner.title"),
          message,
        },
      },
    ],
    collectionOptions: { collectionValue: [], other: [] },
  };
}

export function buildHomeWidgetSnapshots({
  t,
  locale,
  formatPrice,
  formatCompactPrice,
  overview,
  tradeOffers,
  alerts,
  priceUpdates,
  liveScanners,
  widgetSummary,
  cardImageUris,
  logo,
  now,
}: HomeWidgetSnapshotsOptions): HomeWidgetSnapshots {
  const notificationCount = tradeOffers.length + alerts.length;
  const summaryParts = [
    tradeOffers.length > 0 ? t("widgets.tradeOffersCount", { count: tradeOffers.length }) : null,
    alerts.length > 0 ? t("widgets.alertsCount", { count: alerts.length }) : null,
  ].filter((part): part is string => part !== null);
  const latestTradeOffer = tradeOffers[0];
  const latestMessage = latestTradeOffer
    ? t(TRADE_OFFER_TRAY_MESSAGE_KEYS[tradeOfferOfferKind(latestTradeOffer)], {
        name: latestTradeOffer.guestName,
        ...tradeOfferMessageValues(latestTradeOffer),
      })
    : (alerts[0]?.message ?? "");
  const summaryPropsOptions: WidgetSummaryPropsOptions | null = widgetSummary
    ? {
        t,
        locale,
        formatPrice,
        formatCompactPrice,
        summary: widgetSummary,
        cardImageUris,
        logo,
        pendingAcceptedScanIds: new Set(),
        now,
      }
    : null;
  const valueWidgetPropsOptions = widgetSummary?.isValuePending ? null : summaryPropsOptions;

  return {
    collectionValue: valueWidgetPropsOptions ? buildCollectionValueWidgetProps(valueWidgetPropsOptions) : undefined,
    totalCards: summaryPropsOptions ? buildTotalCardsWidgetProps(summaryPropsOptions) : undefined,
    topCards: valueWidgetPropsOptions ? buildTopCardsWidgetProps(valueWidgetPropsOptions) : undefined,
    cardOfTheDay: valueWidgetPropsOptions ? buildCardOfTheDayWidgetProps(valueWidgetPropsOptions) : undefined,
    notifications: {
      status: "ready",
      url: NOTIFICATIONS_WIDGET_URL,
      title: t("alerts.title"),
      message: "",
      count: notificationCount,
      countLabel: t("widgets.notificationsCount", { count: notificationCount }),
      summary: summaryParts.length > 0 ? summaryParts.join(" · ") : t("alerts.empty"),
      latestMessage,
    },
    priceUpdates: priceUpdates === undefined ? undefined : buildPriceUpdatesWidgetProps(t, priceUpdates),
    scannerActivity: liveScanners
      ? buildScannerActivityTimeline({
          t,
          locale,
          title: t("widgets.scanner.title"),
          locks: liveScanners.locks,
          collectionNames: liveScanners.collectionNames,
          overview,
          scanActivity: widgetSummary?.scanActivity ?? [],
          latestDeviceAlert: widgetSummary?.latestDeviceAlert ?? null,
          now,
        })
      : undefined,
    collectionOptions: summaryPropsOptions ? buildWidgetCollectionOptions(summaryPropsOptions) : { collectionValue: [], other: [] },
  };
}
