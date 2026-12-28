import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState } from "react-native";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { orgOverviewQueryOptions } from "@/features/home/api/overview";
import { useAppAlerts } from "@/features/stream/api/use-app-alerts";
import { useScanLocks } from "@/features/stream/api/use-app-stream";
import { businessOverviewQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import { pendingTradeOffersQueryOptions } from "@/features/trade-offers/api/trade-offers";
import { registerBackgroundWidgetRefresh } from "@/features/widgets/api/background-widget-refresh";
import { subscribeToCardReviewWidgetPresses, syncCardReviewWidget } from "@/features/widgets/api/card-review-widget-sync";
import { updateHomeWidgets } from "@/features/widgets/api/update-home-widgets";
import { widgetSummaryQueryOptions } from "@/features/widgets/api/widget-summary";
import { buildHomeWidgetSnapshots, buildSignedOutHomeWidgetSnapshots } from "@/features/widgets/lib/home-widget-snapshots";
import { cacheWidgetCardImages } from "@/features/widgets/lib/widget-card-images";
import { cacheWidgetLogo } from "@/features/widgets/lib/widget-logo";
import { widgetImageUrls } from "@/features/widgets/lib/widget-cards";
import { buildCardReviewWidgetProps } from "@/features/widgets/lib/widget-summary-props";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { useSession } from "@/lib/auth/session";
import { BUSINESS_OVERVIEW_QUERY_KEY, MARKETPLACE_PRICE_UPDATES_QUERY_KEY } from "@/lib/constants/business";
import { TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import {
  EMPTY_CARD_REVIEW_WIDGET_PROPS,
  EMPTY_WIDGET_LOGO,
  HOME_WIDGETS_SUPPORTED,
  SCANNER_ACTIVITY_WIDGET_REFRESH_MS,
  WIDGET_SUMMARY_QUERY_KEY,
} from "@/lib/constants/widgets";

export function useHomeWidgetSync(): void {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { status } = useSession();
  const orgId = useActiveOrgId();
  const pricing = usePricing();
  const isWidgetDataEnabled = HOME_WIDGETS_SUPPORTED && !!orgId;
  const { data: overview } = useQuery({ ...orgOverviewQueryOptions(orgId), enabled: isWidgetDataEnabled });
  const { data: tradeOffers } = useQuery({ ...pendingTradeOffersQueryOptions(orgId), enabled: isWidgetDataEnabled });
  const alerts = useAppAlerts();
  const priceUpdateCardCount = usePriceUpdateCardCount();
  const priceWarningCardCount = usePriceWarningSummary()?.count ?? 0;
  const businessAccess = useQuery({ ...businessAccessQueryOptions(orgId), enabled: isWidgetDataEnabled });
  const isShopAvailable = !!businessAccess.data && !businessAccess.data.isLocked;
  const businessOverviewQuery = useQuery({
    ...businessOverviewQueryOptions(orgId),
    enabled: isWidgetDataEnabled && isShopAvailable,
  });
  const isShopMissing = businessAccess.isError || businessOverviewQuery.isError || (businessAccess.isSuccess && !isShopAvailable);
  const businessOverview = businessOverviewQuery.data ?? (isShopMissing ? null : undefined);
  const locks = useScanLocks();
  const { data: collections } = useQuery({ ...collectionsQueryOptions(orgId), enabled: isWidgetDataEnabled });
  const isAnyScannerRunning = Object.keys(locks).length > 0;
  const { data: widgetSummary, dataUpdatedAt: widgetSummaryUpdatedAt } = useQuery({
    ...widgetSummaryQueryOptions(orgId, isAnyScannerRunning),
    enabled: isWidgetDataEnabled,
  });
  const [scannerRefreshTick, setScannerRefreshTick] = useState(0);
  const [cardReviewSyncTick, setCardReviewSyncTick] = useState(0);
  const [cardImageUris, setCardImageUris] = useState<Map<string, string>>(() => new Map());
  const [logo, setLogo] = useState(EMPTY_WIDGET_LOGO);

  useEffect(() => {
    if (HOME_WIDGETS_SUPPORTED) registerBackgroundWidgetRefresh();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void cacheWidgetLogo()
      .then((cachedLogo) => {
        if (!cancelled) setLogo(cachedLogo);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isAnyScannerRunning) return;
    const timer = setInterval(() => setScannerRefreshTick((tick) => tick + 1), SCANNER_ACTIVITY_WIDGET_REFRESH_MS);
    return () => clearInterval(timer);
  }, [isAnyScannerRunning]);

  useEffect(() => {
    const requestCardReviewSync = () => setCardReviewSyncTick((tick) => tick + 1);
    const unsubscribe = subscribeToCardReviewWidgetPresses(requestCardReviewSync);
    const appStateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") requestCardReviewSync();
      if (state === "background") {
        for (const rootKey of [WIDGET_SUMMARY_QUERY_KEY, "org-overview", TRADE_OFFERS_QUERY_KEY]) {
          void queryClient.invalidateQueries({ queryKey: [rootKey] });
        }
        void queryClient.invalidateQueries({ queryKey: MARKETPLACE_PRICE_UPDATES_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: BUSINESS_OVERVIEW_QUERY_KEY });
      }
    });
    return () => {
      unsubscribe();
      appStateSubscription.remove();
    };
  }, [queryClient]);

  useEffect(() => {
    if (!widgetSummary) return;
    let cancelled = false;
    const imageUrls = widgetImageUrls({ summary: widgetSummary, recentCards: overview?.recentCards ?? [], now: Date.now() });
    void cacheWidgetCardImages(imageUrls).then((uris) => {
      if (!cancelled) setCardImageUris(uris);
    });
    return () => {
      cancelled = true;
    };
  }, [widgetSummary, overview?.recentCards]);

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "signed-in") {
      void syncCardReviewWidget({
        queryClient,
        summaryUpdatedAt: 0,
        buildProps: () => ({
          ...EMPTY_CARD_REVIEW_WIDGET_PROPS,
          status: "signed-out",
          logo,
          title: t("widgets.review.title"),
          message: t("widgets.signedOut"),
        }),
      });
      return;
    }
    if (!widgetSummary) return;
    void syncCardReviewWidget({
      queryClient,
      summaryUpdatedAt: widgetSummaryUpdatedAt,
      buildProps: (pendingAcceptedScanIds) =>
        buildCardReviewWidgetProps({
          t,
          locale: i18n.language,
          formatPrice: pricing.format,
          formatCompactPrice: pricing.formatCompact,
          summary: widgetSummary,
          cardImageUris,
          logo,
          pendingAcceptedScanIds,
          now: Date.now(),
        }),
    });
  }, [status, widgetSummary, widgetSummaryUpdatedAt, cardImageUris, logo, pricing, queryClient, t, i18n.language, cardReviewSyncTick]);

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "signed-in") {
      updateHomeWidgets(buildSignedOutHomeWidgetSnapshots({ t, logo }));
      return;
    }
    if (!overview || !tradeOffers) return;
    updateHomeWidgets(
      buildHomeWidgetSnapshots({
        t,
        locale: i18n.language,
        formatPrice: pricing.format,
        formatCompactPrice: pricing.formatCompact,
        overview,
        tradeOffers,
        alerts,
        businessOverview,
        priceUpdateCardCount,
        priceWarningCardCount,
        liveScanners: {
          locks,
          collectionNames: new Map((collections ?? []).map((collection) => [collection.guid, collection.name])),
        },
        widgetSummary,
        cardImageUris,
        logo,
        now: Date.now(),
      }),
    );
  }, [
    status,
    overview,
    tradeOffers,
    alerts,
    businessOverview,
    priceUpdateCardCount,
    priceWarningCardCount,
    locks,
    collections,
    widgetSummary,
    cardImageUris,
    logo,
    pricing,
    t,
    i18n.language,
    scannerRefreshTick,
  ]);
}
