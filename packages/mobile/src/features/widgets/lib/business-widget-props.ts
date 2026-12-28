import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  businessOverviewTasks,
  formatCompactNumber,
  percentChange,
  type BusinessOverviewTask,
} from "@magic-vault/shared";
import {
  EMPTY_WIDGET_CHANGE,
  MACHINES_WIDGET_URL,
  NOTIFICATIONS_WIDGET_URL,
  PICKS_WIDGET_URL,
  RESERVATIONS_WIDGET_URL,
  SALES_WIDGET_URL,
  SHOP_WIDGET_URL,
  TRADE_OFFERS_WIDGET_URL,
  WIDGET_BACKLOG_TASK_KEYS,
  WIDGET_BUSINESS_TASK_ICONS,
  WIDGET_BUSINESS_TASK_URLS,
  WIDGET_SALES_BAR_DAYS,
} from "@/lib/constants/widgets";
import type { ShopWidgetOptions, ShopWidgetProps, WidgetChange, WidgetTask, WidgetTasksOptions } from "@/lib/interfaces/widgets";

export function buildWidgetTasks({
  t,
  locale,
  tradeOffers,
  alertCount,
  businessOverview,
  priceUpdateCardCount,
  priceWarningCardCount,
  widgetSummary,
}: WidgetTasksOptions): WidgetTask[] {
  const task = (
    key: string,
    icon: WidgetTask["icon"],
    count: number,
    url: string,
    isUrgent = false,
  ): WidgetTask[] =>
    count > 0
      ? [{ key, icon, label: t(`widgets.tasks.${key}`), count: formatCompactNumber(count, locale), url, isUrgent }]
      : [];
  const shopTask = ({ key, count }: BusinessOverviewTask) =>
    task(key, WIDGET_BUSINESS_TASK_ICONS[key], count, WIDGET_BUSINESS_TASK_URLS[key]);
  const shopTasks = businessOverview
    ? businessOverviewTasks(businessOverview, { priceUpdateCardCount, priceWarningCardCount })
    : [];
  const firstReviewCard = widgetSummary?.review.cards[0];
  const onlyTradeOffer = tradeOffers.length === 1 ? tradeOffers[0] : null;
  return [
    ...task("sorterAlert", "exclamationmark.triangle.fill", widgetSummary?.latestDeviceAlert ? 1 : 0, MACHINES_WIDGET_URL, true),
    ...task("alerts", "bell.fill", alertCount, NOTIFICATIONS_WIDGET_URL, true),
    ...task("cardsToPick", "shippingbox.fill", businessOverview?.picks.cardsToPick ?? 0, PICKS_WIDGET_URL),
    ...task(
      "tradeOffers",
      "arrow.left.arrow.right",
      tradeOffers.length,
      onlyTradeOffer ? `mault:///trade-offer/${onlyTradeOffer.guid}` : TRADE_OFFERS_WIDGET_URL,
    ),
    ...shopTasks.filter(({ key }) => !WIDGET_BACKLOG_TASK_KEYS.includes(key)).flatMap(shopTask),
    ...task(
      "review",
      "checkmark.seal.fill",
      widgetSummary?.review.needsReviewCount ?? 0,
      firstReviewCard ? `mault:///review-grid?guid=${firstReviewCard.collectionGuid}` : NOTIFICATIONS_WIDGET_URL,
    ),
    ...shopTasks.filter(({ key }) => WIDGET_BACKLOG_TASK_KEYS.includes(key)).flatMap(shopTask),
  ];
}

export function buildShopWidgetProps({
  t,
  locale,
  logo,
  formatPrice,
  formatCompactPrice,
  businessOverview,
}: ShopWidgetOptions): ShopWidgetProps {
  const { sales, picks, reservations, workflow } = businessOverview;
  const canViewSales = !businessOverview.areSalesHidden;
  const showsRevenue = canViewSales && sales.total !== null;
  const formattedCount = (count: number) => formatCompactNumber(count, locale);
  const current = showsRevenue ? (sales.total ?? 0) : sales.cardCount;
  const previous = showsRevenue ? workflow?.previousSales.total : workflow?.previousSales.cardCount;
  const percent = canViewSales && previous != null ? percentChange(current, previous) : null;
  const change: WidgetChange =
    percent === null
      ? EMPTY_WIDGET_CHANGE
      : {
          direction: percent > 0 ? "up" : percent < 0 ? "down" : "flat",
          percent: new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" }).format(
            percent / 100,
          ),
          amount: "",
          label: t("widgets.shop.versusBefore"),
        };
  const days = sales.history.slice(-WIDGET_SALES_BAR_DAYS);
  const today = days[days.length - 1];
  const barValue = (day: (typeof days)[number]) => (showsRevenue ? (day.revenue ?? 0) : day.cardCount);
  const hasSales = days.some((day) => barValue(day) > 0);
  const caption = t(showsRevenue ? "widgets.shop.revenueCaption" : "widgets.shop.soldCaption", {
    days: BUSINESS_OVERVIEW_SALES_DAYS,
  });
  const cardsToPickLabel = t("widgets.shop.cardsToPick", {
    count: picks.cardsToPick,
    formattedCount: formattedCount(picks.cardsToPick),
  });
  return {
    kind: "shop",
    status: "ready",
    logo,
    url: SHOP_WIDGET_URL,
    title: t("widgets.shop.title"),
    message: "",
    figure: !canViewSales
      ? formattedCount(picks.openPickCount)
      : showsRevenue
        ? formatCompactPrice(current)
        : formattedCount(current),
    caption: canViewSales ? caption : t("widgets.shop.openPicks"),
    change,
    bars: canViewSales && hasSales ? days.map((day) => ({ value: barValue(day), isLatest: day === today })) : [],
    figures: [
      ...(canViewSales && today
        ? [
            {
              key: "today",
              icon: "dollarsign.circle.fill" as const,
              label: t("widgets.shop.today"),
              count: showsRevenue ? formatCompactPrice(today.revenue ?? 0) : formattedCount(today.cardCount),
              url: SALES_WIDGET_URL,
              isUrgent: false,
            },
          ]
        : []),
      {
        key: "cardsToPick",
        icon: "shippingbox.fill",
        label: t("widgets.tasks.cardsToPick"),
        count: formattedCount(picks.cardsToPick),
        url: PICKS_WIDGET_URL,
        isUrgent: false,
      },
      ...(reservations
        ? [
            {
              key: "readyForPickup",
              icon: "bag.fill" as const,
              label: t("widgets.tasks.readyForPickup"),
              count: formattedCount(reservations.readyForPickup),
              url: RESERVATIONS_WIDGET_URL,
              isUrgent: false,
            },
          ]
        : []),
    ],
    cardsToPick: picks.cardsToPick,
    cardsToPickLabel,
    accessibilityText: [
      showsRevenue ? formatPrice(current) : canViewSales ? formattedCount(current) : formattedCount(picks.openPickCount),
      canViewSales ? caption : t("widgets.shop.openPicks"),
      change.percent ? `${change.percent} ${change.label}` : "",
    ]
      .filter(Boolean)
      .join(", "),
  };
}
