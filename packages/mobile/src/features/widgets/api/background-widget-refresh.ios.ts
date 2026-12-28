import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import {
  businessOverviewQueryOptions,
  marketplacePriceUpdatesQueryOptions,
  priceWarningSummaryQueryOptions,
} from "@/features/business/api/business";
import { businessSettingsQueryOptions } from "@/features/business/api/business-access";
import { orgOverviewQueryOptions } from "@/features/home/api/overview";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { activeAnnouncementsQueryOptions } from "@/features/stream/api/announcements";
import { pendingTradeOffersQueryOptions } from "@/features/trade-offers/api/trade-offers";
import { syncCardReviewWidget } from "@/features/widgets/api/card-review-widget-sync";
import { updateHomeWidgets } from "@/features/widgets/api/update-home-widgets";
import { widgetSummaryQueryOptions } from "@/features/widgets/api/widget-summary";
import { buildHomeWidgetSnapshots } from "@/features/widgets/lib/home-widget-snapshots";
import { cacheWidgetCardImages } from "@/features/widgets/lib/widget-card-images";
import { cacheWidgetLogo } from "@/features/widgets/lib/widget-logo";
import { widgetImageUrls } from "@/features/widgets/lib/widget-cards";
import { buildCardReviewWidgetProps } from "@/features/widgets/lib/widget-summary-props";
import { getSessionSnapshot, restoreSession } from "@/lib/auth/session";
import {
  BACKGROUND_WIDGET_REFRESH_MINIMUM_INTERVAL_MINUTES,
  BACKGROUND_WIDGET_REFRESH_TASK_NAME,
} from "@/lib/constants/widgets";
import type { HomeWidgetShopData } from "@/lib/interfaces/widgets";
import i18n from "@/lib/i18n";
import { priceFormatterFor } from "@/lib/pricing";
import { queryClient } from "@/lib/query-client";

async function loadShopData(orgId: string): Promise<HomeWidgetShopData> {
  const { access } = await queryClient.fetchQuery({ ...businessSettingsQueryOptions(orgId), staleTime: 0 });
  if (access.isLocked) return { businessOverview: null, priceUpdateCardCount: 0, priceWarningCardCount: 0 };
  const [businessOverview, priceUpdateCardCount, priceWarningCardCount] = await Promise.all([
    queryClient.fetchQuery({ ...businessOverviewQueryOptions(orgId), staleTime: 0 }),
    queryClient
      .fetchQuery({ ...marketplacePriceUpdatesQueryOptions(orgId, true), staleTime: 0 })
      .then((updates) => updates.totalUpdateCount)
      .catch(() => 0),
    queryClient
      .fetchQuery({ ...priceWarningSummaryQueryOptions(orgId, true), staleTime: 0 })
      .then((warnings) => warnings.count)
      .catch(() => 0),
  ]);
  return { businessOverview, priceUpdateCardCount, priceWarningCardCount };
}

async function refreshHomeWidgetsWhileAppIsInBackground(): Promise<void> {
  if (getSessionSnapshot().status === "loading") await restoreSession();
  const { status, activeOrgId: orgId } = getSessionSnapshot();
  if (status !== "signed-in" || !orgId) return;

  const [overview, tradeOffers, announcements, widgetSummary, orgSettings, logo, shopData] = await Promise.all([
    queryClient.fetchQuery({ ...orgOverviewQueryOptions(orgId), staleTime: 0 }),
    queryClient.fetchQuery({ ...pendingTradeOffersQueryOptions(orgId), staleTime: 0 }),
    queryClient.fetchQuery({ ...activeAnnouncementsQueryOptions(orgId), staleTime: 0 }),
    queryClient.fetchQuery({ ...widgetSummaryQueryOptions(orgId, false), staleTime: 0 }),
    queryClient.ensureQueryData(orgSettingsQueryOptions(orgId)),
    cacheWidgetLogo(),
    loadShopData(orgId).catch(
      (): HomeWidgetShopData => ({ businessOverview: undefined, priceUpdateCardCount: 0, priceWarningCardCount: 0 }),
    ),
  ]);
  const now = Date.now();
  const cardImageUris = await cacheWidgetCardImages(
    widgetImageUrls({ summary: widgetSummary, recentCards: overview.recentCards, now }),
  );
  const pricing = priceFormatterFor(orgSettings.priceSource, orgSettings.conditionMultipliers);
  const summaryPropsOptions = {
    t: i18n.t,
    locale: i18n.language,
    formatPrice: pricing.format,
    formatCompactPrice: pricing.formatCompact,
    summary: widgetSummary,
    cardImageUris,
    logo,
    now,
  };

  updateHomeWidgets(
    buildHomeWidgetSnapshots({
      ...summaryPropsOptions,
      overview,
      tradeOffers,
      alerts: announcements,
      ...shopData,
      liveScanners: null,
      widgetSummary,
    }),
  );
  await syncCardReviewWidget({
    queryClient,
    summaryUpdatedAt: summaryPropsOptions.now,
    buildProps: (pendingAcceptedScanIds) => buildCardReviewWidgetProps({ ...summaryPropsOptions, pendingAcceptedScanIds }),
  });
}

TaskManager.defineTask(BACKGROUND_WIDGET_REFRESH_TASK_NAME, async () => {
  try {
    await refreshHomeWidgetsWhileAppIsInBackground();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export function registerBackgroundWidgetRefresh(): void {
  void BackgroundTask.registerTaskAsync(BACKGROUND_WIDGET_REFRESH_TASK_NAME, {
    minimumInterval: BACKGROUND_WIDGET_REFRESH_MINIMUM_INTERVAL_MINUTES,
  }).catch(() => undefined);
}
