import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { marketplacePriceUpdatesQueryOptions } from "@/features/business/api/business";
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
import { buildCardReviewWidgetProps, widgetSummaryImageUrls } from "@/features/widgets/lib/widget-summary-props";
import { getSessionSnapshot, restoreSession } from "@/lib/auth/session";
import {
  BACKGROUND_WIDGET_REFRESH_MINIMUM_INTERVAL_MINUTES,
  BACKGROUND_WIDGET_REFRESH_TASK_NAME,
} from "@/lib/constants/widgets";
import i18n from "@/lib/i18n";
import { priceFormatterFor } from "@/lib/pricing";
import { queryClient } from "@/lib/query-client";

async function refreshHomeWidgetsWhileAppIsInBackground(): Promise<void> {
  if (getSessionSnapshot().status === "loading") await restoreSession();
  const { status, activeOrgId: orgId } = getSessionSnapshot();
  if (status !== "signed-in" || !orgId) return;

  const [overview, tradeOffers, announcements, widgetSummary, orgSettings, logo] = await Promise.all([
    queryClient.fetchQuery({ ...orgOverviewQueryOptions(orgId), staleTime: 0 }),
    queryClient.fetchQuery({ ...pendingTradeOffersQueryOptions(orgId), staleTime: 0 }),
    queryClient.fetchQuery({ ...activeAnnouncementsQueryOptions(orgId), staleTime: 0 }),
    queryClient.fetchQuery({ ...widgetSummaryQueryOptions(orgId, false), staleTime: 0 }),
    queryClient.ensureQueryData(orgSettingsQueryOptions(orgId)),
    cacheWidgetLogo(),
  ]);
  const priceUpdates = await queryClient
    .fetchQuery({ ...marketplacePriceUpdatesQueryOptions(orgId, true), staleTime: 0 })
    .catch(() => undefined);
  const cardImageUris = await cacheWidgetCardImages(widgetSummaryImageUrls({ summary: widgetSummary }));
  const pricing = priceFormatterFor(orgSettings.priceSource, orgSettings.conditionMultipliers);
  const summaryPropsOptions = {
    t: i18n.t,
    locale: i18n.language,
    formatPrice: pricing.format,
    formatCompactPrice: pricing.formatCompact,
    summary: widgetSummary,
    cardImageUris,
    logo,
    now: Date.now(),
  };

  updateHomeWidgets(
    buildHomeWidgetSnapshots({
      ...summaryPropsOptions,
      overview,
      tradeOffers,
      alerts: announcements,
      priceUpdates,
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
