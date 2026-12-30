import { useQuery } from "@tanstack/react-query";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { PRICE_REVIEW_ROUTE, PRICE_UPDATES_REVIEW_VIEW } from "@/lib/constants/business";
import {
  cardPriceChangeInLatestUpdateOf,
  linkedPiMachineId,
  RASPBERRY_PI_HUB_BUSY_STATUS_KEYS,
  raspberryPiHubStatus,
  valueChangeOf,
  type OrgOverviewCard,
} from "@magic-vault/shared";
import { useRaspberryPiHub } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { MACHINES_ROUTE } from "@/lib/constants/machines";
import { router, useIsFocused } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import { useCompactCount } from "@/hooks/use-compact-count";
import { EmptyState } from "@/components/ui/empty-state";
import Animated from "react-native-reanimated";
import { ListGroup } from "@/components/ui/list-group";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SectionSkeleton } from "@/components/ui/section-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { Surface } from "@/components/ui/surface";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { FeatureHighlightsPrompt } from "@/features/feature-highlights/components/feature-highlights-prompt";
import { orgOverviewQueryOptions } from "@/features/home/api/overview";
import { HomeActivityFigure } from "@/features/home/components/home-activity-figure";
import { HomeCardRail } from "@/features/home/components/home-card-rail";
import { HomeCollectionRail } from "@/features/home/components/home-collection-rail";
import { QuickActions } from "@/components/ui/quick-actions";
import { HomeHero } from "@/features/home/components/home-hero";
import { EmailVerificationBanner } from "@/features/account/components/email-verification-banner";
import { HomeHighlightRow } from "@/features/home/components/home-highlight-row";
import { HomeTopCardsList } from "@/features/home/components/home-top-cards-list";
import { useSetupGuideAutoStart } from "@/features/onboarding/api/use-setup-guide-auto-start";
import { ScanCalendarHeatmap } from "@/features/home/components/scan-calendar-heatmap";
import { usePendingSaves } from "@/features/scanner/api/use-pending-saves";
import { useWarmScanModels } from "@/features/scanner/api/use-warm-scan-models";
import { NewTradeSheets } from "@/features/trade-offers/components/new-trade-sheets";
import { pendingTradeOffersQueryOptions } from "@/features/trade-offers/api/trade-offers";
import { ColumnChart } from "@/features/stats/components/column-chart";
import { useScanLocks } from "@/features/stream/api/use-app-stream";
import { widgetSummaryQueryOptions } from "@/features/widgets/api/widget-summary";
import { useActiveOrgId } from "@/hooks/use-org";
import { refreshOrganizations, useSession } from "@/lib/auth/session";
import { useWarmLastOpenedCollection } from "@/hooks/use-warm-last-opened-collection";
import { usePricing } from "@/hooks/use-pricing";
import {
  HOME_CARD_OF_THE_DAY_TILE_WIDTH,
  HOME_COLLECTION_RAIL_COUNT,
  HOME_SKELETON_HEIGHTS,
  HOME_TOP_CARDS_LIST_COUNT,
} from "@/lib/constants/home";
import type { NewTradeSheet } from "@/lib/interfaces/trade-offers";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import { CONTENT_REVEAL_ENTERING } from "@/lib/constants/motion";
import { useSwipeReviewEnabled } from "@/features/cards/api/use-swipe-review-enabled";
import { openOrgReview, valueChangeCaption } from "@/features/home/lib/org-review";

export default function HomeScreen() {
  const whenMotionAllowed = useLayoutMotion();
  const { t, i18n } = useTranslation();
  const pricing = usePricing();
  const orgId = useActiveOrgId();
  const hasNoOrganization = useSession().organizations.length === 0;
  const locks = useScanLocks();
  const isScreenFocused = useIsFocused();
  const isAnyScannerRunning = Object.keys(locks).length > 0;
  const overview = useQuery(orgOverviewQueryOptions(orgId));
  const summary = useQuery(widgetSummaryQueryOptions(orgId, isAnyScannerRunning));
  const collections = useQuery(collectionsQueryOptions(orgId));
  const pendingTradeOffers = useQuery(pendingTradeOffersQueryOptions(orgId));
  const isHomeLoaded = !overview.isPending;
  useWarmLastOpenedCollection(collections.data, isHomeLoaded);
  useWarmScanModels(isHomeLoaded);
  const locale = i18n.language;
  const compactCount = useCompactCount();
  const overviewData = overview.data;
  useSetupGuideAutoStart(overviewData?.cardCount ?? null, isScreenFocused);
  const summaryData = summary.data;
  const collectionNames = new Map((collections.data ?? []).map((collection) => [collection.guid, collection.name]));

  const change = summaryData ? valueChangeOf(summaryData.all, pricing.format, locale) : null;
  const changeCaption = valueChangeCaption(summaryData?.all.previousDay, t, locale);

  const reviewCount = summaryData?.review.needsReviewCount ?? 0;
  const firstReviewCard = summaryData?.review.cards[0];
  const scanActivityByCollection = new Map((summaryData?.scanActivity ?? []).map((activity) => [activity.collectionGuid, activity]));
  const raspberryPiHub = useRaspberryPiHub();
  const busyRaspberryPis = raspberryPiHub.entries
    .map((entry) => ({ ...entry, statusKey: raspberryPiHubStatus(entry.host, entry.machine) }))
    .filter((entry) => RASPBERRY_PI_HUB_BUSY_STATUS_KEYS.includes(entry.statusKey));
  const raspberryPiCollectionGuids = new Set(busyRaspberryPis.map((entry) => entry.host.scanState?.collectionGuid));
  const liveScanners = Object.entries(locks).filter(([guid]) => !raspberryPiCollectionGuids.has(guid));
  const isSwipeReviewEnabled = useSwipeReviewEnabled();
  const openReview = () => openOrgReview(firstReviewCard, isSwipeReviewEnabled);
  const pendingTradeOfferList = pendingTradeOffers.data ?? [];
  const priceUpdateCardCount = usePriceUpdateCardCount();
  const { pendingCount: pendingSaveCount } = usePendingSaves();
  const [newTradeSheet, setNewTradeSheet] = useState<NewTradeSheet | null>(null);
  const recentCollections = [...(collections.data ?? [])]
    .sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime())
    .slice(0, HOME_COLLECTION_RAIL_COUNT);

  const cardOfTheDayPriceChange = (card: OrgOverviewCard) => cardPriceChangeInLatestUpdateOf(card, pricing.format, locale);
  const cardOfTheDayCaption = (card: OrgOverviewCard) => {
    const price = card.price != null ? pricing.format(card.price) : null;
    return cardOfTheDayPriceChange(card)
      ? (price ?? "")
      : [price, card.collectionName].filter(Boolean).join(" · ");
  };

  const refresh = () =>
    hasNoOrganization
      ? refreshOrganizations()
      : Promise.all([overview.refetch(), summary.refetch(), collections.refetch(), pendingTradeOffers.refetch()]);

  return (
    <Screen onRefresh={refresh}>
      <EmailVerificationBanner />
      {overview.isError && !overviewData ? (
        <QueryErrorState
          title={t("home.loadFailed")}
          error={overview.error}
          onRetry={() => void overview.refetch()}
          isRetrying={overview.isFetching}
        />
      ) : null}

      {hasNoOrganization ? (
        <EmptyState
          icon="account"
          title={t("home.noOrganization.title")}
          description={t("home.noOrganization.description")}
          action={
            <View style={{ gap: SPACING.sm }}>
              <Button label={t("home.noOrganization.create")} onPress={() => router.push("/organization-new")} />
              <Button variant="secondary" label={t("home.noOrganization.refresh")} onPress={() => void refreshOrganizations()} />
            </View>
          }
        />
      ) : overview.isPending ? (
        <View style={{ gap: SPACING.lg + SPACING.xs }}>
          <Skeleton height={HOME_SKELETON_HEIGHTS.hero} radius={SURFACE_RADIUS} />
          <SectionSkeleton>
            <ListSkeleton rows={HOME_TOP_CARDS_LIST_COUNT} leading="thumbnail" hasSubtitle />
          </SectionSkeleton>
        </View>
      ) : overviewData ? (
        <Animated.View entering={whenMotionAllowed(CONTENT_REVEAL_ENTERING)} style={{ gap: SPACING.lg + SPACING.xs }}>
          <HomeHero
            label={t("home.hero.value")}
            value={
              overviewData.isValuePending ? t("home.hero.valueCalculating") : pricing.format(overviewData.totalValue)
            }
            change={change}
            changeCaption={changeCaption}
            sparklineValues={
              summaryData && summaryData.all.valueHistory.length >= 2
                ? summaryData.all.valueHistory.map((point) => point.totalValue)
                : []
            }
            onPress={() => router.push("/stats")}
            accessibilityHint={t("home.hero.openStats")}
            stats={[
              { label: t("home.hero.cards"), ...compactCount(overviewData.cardCount) },
              { label: t("home.hero.collections"), ...compactCount(overviewData.collectionCount) },
              ...(summaryData ? [{ label: t("home.hero.scanned"), ...compactCount(summaryData.scansAllTime) }] : []),
            ]}
          />

          {overviewData.cardCount === 0 && collections.data && collections.data.length > 0 ? (
            <EmptyState
              icon="scan"
              title={t("home.firstRun.title")}
              description={t("home.firstRun.scanDescription")}
              action={<Button icon="scan" label={t("home.firstRun.startScanning")} onPress={() => router.navigate("/scan")} />}
            />
          ) : null}

          {overviewData.collectionCount === 0 && collections.data?.length === 0 ? (
            <EmptyState
              icon="collections"
              title={t("home.firstRun.title")}
              description={t("home.firstRun.description")}
              action={
                <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: SPACING.sm }}>
                  <Button icon="plus" label={t("home.firstRun.createCollection")} onPress={() => router.push("/collection-new")} />
                  <Button
                    variant="secondary"
                    label={t("home.firstRun.startScanning")}
                    onPress={() => router.navigate("/scan")}
                  />
                </View>
              }
            />
          ) : null}

          {recentCollections.length > 0 ? (
            <QuickActions
              actions={[
                { key: "scan", icon: "scan", label: t("home.quickActions.scan"), isPrimary: true, onPress: () => router.navigate("/scan") },
                { key: "photoScan", icon: "multiCard", label: t("home.quickActions.photoScan"), onPress: () => router.push("/batch-scan") },
                { key: "addCard", icon: "plus", label: t("home.quickActions.addCard"), onPress: () => router.push("/quick-add") },
                { key: "trade", icon: "transfer", label: t("home.quickActions.trade"), onPress: () => setNewTradeSheet("kind") },
              ]}
            />
          ) : null}

          {liveScanners.length > 0 ||
          busyRaspberryPis.length > 0 ||
          reviewCount > 0 ||
          pendingTradeOfferList.length > 0 ||
          pendingSaveCount > 0 ||
          priceUpdateCardCount > 0 ? (
            <ListGroup>
              {pendingSaveCount > 0 ? (
                <HomeHighlightRow
                  icon="upload"
                  tone="neutral"
                  title={t("account.pendingSaves.title", { count: pendingSaveCount })}
                  description={t("account.pendingSaves.description")}
                  actionLabel={t("home.pendingSaves.open")}
                  onPress={() => router.push("/menu")}
                />
              ) : null}
              {busyRaspberryPis.map((entry) => (
                <HomeHighlightRow
                  key={entry.host.guid}
                  icon={entry.statusKey === "attention" ? "warning" : "sorter"}
                  tone={entry.statusKey === "attention" ? "warning" : "success"}
                  title={t(`home.raspberryPi.${entry.statusKey}`, { name: entry.host.name })}
                  description={t("home.raspberryPi.progress", { count: entry.host.scanState?.cardsScanned ?? 0 })}
                  actionLabel={t("machines.hub.open", { name: entry.host.name })}
                  onPress={() => router.push({ pathname: MACHINES_ROUTE, params: { machine: linkedPiMachineId(entry.host.guid) } })}
                />
              ))}
              {liveScanners.map(([collectionGuid, lock]) => {
                const activity = scanActivityByCollection.get(collectionGuid);
                return (
                  <HomeHighlightRow
                    key={collectionGuid}
                    icon="live"
                    tone="warning"
                    title={t("home.live.title", {
                      name: lock.displayName,
                      collection: collectionNames.get(collectionGuid) ?? t("widgets.scanner.unknownCollection"),
                    })}
                    description={
                      activity
                        ? t("widgets.scanner.progress", {
                            count: activity.sessionScanCount,
                            rate: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(activity.scansPerMinute),
                          })
                        : t("home.live.scanning")
                    }
                    actionLabel={t("home.live.open")}
                    onPress={() => router.push({ pathname: "/collection/[guid]", params: { guid: collectionGuid } })}
                  />
                );
              })}
              {reviewCount > 0 ? (
                <HomeHighlightRow
                  icon="help"
                  tone="warning"
                  title={t("home.review.title", { count: reviewCount })}
                  description={t("home.review.description")}
                  actionLabel={t("home.review.open")}
                  onPress={openReview}
                />
              ) : null}
              {pendingTradeOfferList.length > 0 ? (
                <HomeHighlightRow
                  icon="transfer"
                  tone="primary"
                  title={t("home.trades.title", { count: pendingTradeOfferList.length })}
                  description={t("home.trades.description")}
                  actionLabel={t("home.trades.open")}
                  onPress={() =>
                    pendingTradeOfferList.length === 1
                      ? router.push({ pathname: "/trade-offer/[guid]", params: { guid: pendingTradeOfferList[0].guid } })
                      : router.navigate({ pathname: "/collections", params: { view: "trades" } })
                  }
                />
              ) : null}
              {priceUpdateCardCount > 0 ? (
                <HomeHighlightRow
                  icon="refresh"
                  tone="warning"
                  title={t("home.priceUpdates.title", { count: priceUpdateCardCount })}
                  description={t("home.priceUpdates.description")}
                  actionLabel={t("home.priceUpdates.open")}
                  onPress={() => router.push({ pathname: PRICE_REVIEW_ROUTE, params: { view: PRICE_UPDATES_REVIEW_VIEW } })}
                />
              ) : null}
            </ListGroup>
          ) : null}

          <HomeCollectionRail
            title={t("home.jumpBackIn")}
            collections={recentCollections}
            action={{ label: t("home.seeAllCollections"), onPress: () => router.navigate("/collections") }}
          />

          <HomeTopCardsList
            title={t("home.topCards")}
            cards={overviewData.topCards.slice(0, HOME_TOP_CARDS_LIST_COUNT)}
            priceOf={(card) => (card.price != null ? pricing.format(card.price) : undefined)}
            action={{ label: t("home.seeAllStats"), onPress: () => router.push("/stats") }}
          />

          {summary.isPending || (summaryData && summaryData.all.cardsOfTheDay.length > 0) ? (
            <HomeCardRail
              title={t("home.cardOfTheDay")}
              cards={summaryData?.all.cardsOfTheDay ?? []}
              isLoading={summary.isPending}
              tileWidth={HOME_CARD_OF_THE_DAY_TILE_WIDTH}
              captionOf={cardOfTheDayCaption}
              priceChangeOf={cardOfTheDayPriceChange}
            />
          ) : null}

          {overviewData.cardCount > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <SectionHeader title={t("home.activity.title")} />
              <Surface style={{ gap: SPACING.md }}>
                <View style={{ flexDirection: "row", gap: SPACING.xl }}>
                  <HomeActivityFigure {...compactCount(overviewData.scansToday)} label={t("home.activity.today")} />
                  <HomeActivityFigure
                    {...compactCount(overviewData.scansByDay.reduce((sum, day) => sum + day.count, 0))}
                    label={t("home.activity.lastDays", { count: overviewData.scansByDay.length })}
                  />
                </View>
                {overviewData.scanCalendar ? (
                  <ScanCalendarHeatmap days={overviewData.scanCalendar} />
                ) : (
                  <ColumnChart
                    data={overviewData.scansByDay.map((day) => ({
                      key: day.date,
                      label: new Date(`${day.date}T00:00:00Z`).toLocaleDateString(locale, {
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC",
                      }),
                      value: day.count,
                    }))}
                    formatValue={(value) => t("home.activity.scans", { count: value })}
                    accessibilityLabel={t("home.activity.chartLabel", { count: overviewData.scansByDay.length })}
                  />
                )}
              </Surface>
            </View>
          ) : null}

          <HomeCardRail
            title={t("home.recentScans")}
            cards={overviewData.recentCards}
            captionOf={(card) => card.collectionName}
          />
        </Animated.View>
      ) : null}
      <FeatureHighlightsPrompt isHomeLoaded={isHomeLoaded} />
      <NewTradeSheets openSheet={newTradeSheet} onOpenSheetChange={setNewTradeSheet} />
    </Screen>
  );
}
