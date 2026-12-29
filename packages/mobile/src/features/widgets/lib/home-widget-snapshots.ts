import { buildShopWidgetProps, buildWidgetTasks } from "@/features/widgets/lib/business-widget-props";
import { buildScannerActivityTimeline } from "@/features/widgets/lib/scanner-activity-timeline";
import { toWidgetCard } from "@/features/widgets/lib/widget-cards";
import {
  buildCollectionValueWidgetProps,
  buildPriceMoversWidgetProps,
  buildScanTotalWidgetProps,
  buildShowcaseWidgetProps,
  buildWidgetCollectionOptions,
} from "@/features/widgets/lib/widget-summary-props";
import {
  EMPTY_COLLECTION_VALUE_WIDGET_PROPS,
  EMPTY_PRICE_MOVERS_WIDGET_PROPS,
  EMPTY_SCAN_TOTAL_WIDGET_PROPS,
  EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS,
  EMPTY_SHOP_WIDGET_PROPS,
  EMPTY_SHOWCASE_WIDGET_PROPS,
  EMPTY_TASKS_WIDGET_PROPS,
  WIDGET_RECENT_CARDS_LIMIT,
} from "@/lib/constants/widgets";
import type {
  HomeWidgetSnapshots,
  HomeWidgetSnapshotsOptions,
  SignedOutHomeWidgetSnapshotsOptions,
  WidgetSummaryPropsOptions,
} from "@/lib/interfaces/widgets";

export function buildSignedOutHomeWidgetSnapshots({ t, logo }: SignedOutHomeWidgetSnapshotsOptions): HomeWidgetSnapshots {
  const signedOut = { status: "signed-out", logo, message: t("widgets.signedOut") } as const;
  return {
    collectionValue: { ...EMPTY_COLLECTION_VALUE_WIDGET_PROPS, ...signedOut, title: t("widgets.collectionValueTitle") },
    priceMovers: { ...EMPTY_PRICE_MOVERS_WIDGET_PROPS, ...signedOut, title: t("widgets.movers.title") },
    showcase: { ...EMPTY_SHOWCASE_WIDGET_PROPS, ...signedOut, title: t("widgets.showcase.title") },
    tasks: { ...EMPTY_TASKS_WIDGET_PROPS, ...signedOut, title: t("widgets.tasks.title") },
    shop: { ...EMPTY_SHOP_WIDGET_PROPS, ...signedOut, title: t("widgets.shop.title") },
    scanTotal: { ...EMPTY_SCAN_TOTAL_WIDGET_PROPS, ...signedOut, title: t("widgets.scanTotal.title") },
    scannerActivity: [
      {
        date: new Date(),
        props: { ...EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS, ...signedOut, title: t("widgets.scanner.title") },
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
  businessOverview,
  priceUpdateCardCount,
  priceWarningCardCount,
  liveScanners,
  widgetSummary,
  cardImageUris,
  logo,
  now,
}: HomeWidgetSnapshotsOptions): HomeWidgetSnapshots {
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
  const tasks =
    businessOverview === undefined || !widgetSummary
      ? undefined
      : buildWidgetTasks({
          t,
          locale,
          tradeOffers,
          alertCount: alerts.length,
          businessOverview,
          priceUpdateCardCount,
          priceWarningCardCount,
          widgetSummary,
        });

  return {
    collectionValue: valueWidgetPropsOptions ? buildCollectionValueWidgetProps(valueWidgetPropsOptions) : undefined,
    priceMovers: valueWidgetPropsOptions ? buildPriceMoversWidgetProps(valueWidgetPropsOptions) : undefined,
    showcase: valueWidgetPropsOptions ? buildShowcaseWidgetProps(valueWidgetPropsOptions) : undefined,
    tasks: tasks && {
      ...EMPTY_TASKS_WIDGET_PROPS,
      status: "ready",
      logo,
      title: t("widgets.tasks.title"),
      tasks,
      countLabel: t("widgets.tasks.count", { count: tasks.length }),
      doneTitle: t("widgets.review.doneTitle"),
      doneMessage: t("widgets.tasks.doneMessage"),
    },
    shop:
      businessOverview === undefined
        ? undefined
        : businessOverview === null
          ? {
              ...EMPTY_SHOP_WIDGET_PROPS,
              logo,
              title: t("widgets.shop.title"),
              message: t("widgets.shop.unavailable"),
            }
          : buildShopWidgetProps({ t, locale, logo, formatPrice, formatCompactPrice, businessOverview }),
    scanTotal: summaryPropsOptions ? buildScanTotalWidgetProps(summaryPropsOptions) : undefined,
    scannerActivity: liveScanners
      ? buildScannerActivityTimeline({
          t,
          locale,
          logo,
          locks: liveScanners.locks,
          collectionNames: liveScanners.collectionNames,
          overview,
          scanActivity: widgetSummary?.scanActivity ?? [],
          latestDeviceAlert: widgetSummary?.latestDeviceAlert ?? null,
          recentCards: overview.recentCards
            .slice(0, WIDGET_RECENT_CARDS_LIMIT)
            .map((card) => toWidgetCard(card, { t, locale, formatPrice, cardImageUris })),
          now,
        })
      : undefined,
    collectionOptions: summaryPropsOptions ? buildWidgetCollectionOptions(summaryPropsOptions) : { collectionValue: [], other: [] },
  };
}
