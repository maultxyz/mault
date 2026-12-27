import { MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SectionHeader } from "@/components/ui/section-header";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { businessOverviewQueryOptions, marketplacePriceUpdatesQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import {
  useMarketplacePriceUpdatesEnabled,
  useReleasedMarketplaces,
} from "@/features/business/api/use-marketplace-listings-enabled";
import { ListingCollectionRows } from "@/features/business/components/listing-collection-rows";
import { ListingMarketplaceRows } from "@/features/business/components/listing-marketplace-rows";
import { ListingsSkeleton } from "@/features/business/components/listings-skeleton";
import { listingMarketplaceRows, sortedListingCollections } from "@/features/business/lib/listings";
import { marketplaceStatusQueryOptions } from "@/features/marketplaces/api/marketplaces";
import { useMarketplaceSyncEnabled } from "@/features/marketplaces/api/use-marketplace-sync-enabled";
import { useCompactCount } from "@/hooks/use-compact-count";
import { useActiveOrgId } from "@/hooks/use-org";
import { LISTED_CARDS_ROUTE, PRICE_REVIEW_ROUTE, PRICE_UPDATES_REVIEW_VIEW } from "@/lib/constants/business";
import { MARKETPLACES_SETTINGS_PATH } from "@/lib/constants/settings";
import { SPACING } from "@/lib/constants/theme";
import type { ListingsViewProps } from "@/lib/interfaces/business";

export function ListingsView({ onOpenIntakes }: ListingsViewProps) {
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const compactCount = useCompactCount();
  const marketplaces = useReleasedMarketplaces();
  const overview = useQuery(businessOverviewQueryOptions(orgId));
  const access = useQuery(businessAccessQueryOptions(orgId));
  const isUsable = !!access.data && !access.data.isLocked;
  const canManage = isUsable && access.data.canManageSettings;
  const showsPriceUpdates = useMarketplacePriceUpdatesEnabled() && canManage;
  const showsActivity = useMarketplaceSyncEnabled() && isUsable && (canManage || access.data.canFulfilOrders);
  const priceUpdates = useQuery(marketplacePriceUpdatesQueryOptions(orgId, showsPriceUpdates));
  const statusQuery = useQuery({ ...marketplaceStatusQueryOptions(orgId), enabled: !!orgId && showsActivity });

  if (overview.isPending || access.isPending) return <ListingsSkeleton />;
  if (!overview.data) {
    return (
      <QueryErrorState
        title={t("business.loadFailed")}
        error={overview.error}
        onRetry={() => void overview.refetch()}
        isRetrying={overview.isRefetching}
      />
    );
  }

  const readiness = overview.data.listingReadiness;
  const collections = sortedListingCollections(readiness?.collections ?? []);
  if (collections.length === 0) {
    return (
      <EmptyState
        icon="store"
        title={t("business.listings.empty.title")}
        description={t("business.listings.empty.description")}
        action={<Button icon="coins" label={t("business.listings.empty.action")} onPress={onOpenIntakes} />}
      />
    );
  }

  const statuses = statusQuery.data?.data?.marketplaces ?? null;
  const rows = listingMarketplaceRows({
    marketplaces,
    overview: overview.data,
    priceUpdates: showsPriceUpdates ? (priceUpdates.data ?? null) : null,
    statuses: showsActivity ? statuses : null,
  });
  const readyCardCount = readiness?.readyCardCount ?? 0;
  const listedCardCount = collections.reduce((sum, collection) => sum + collection.listedCardCount, 0);
  const recentlyListedCardCount = rows.reduce((sum, row) => sum + row.recentlyListedCardCount, 0);
  const takeDownCardCount = rows.reduce(
    (sum, { status }) => sum + (status?.syncsStock ? status.pendingStockRemovalCount : 0),
    0,
  );
  const unmarkedCollection = collections.find((collection) => collection.notReadyCardCount > 0);
  const failedQueries = [priceUpdates, statusQuery].filter((query) => query.isError && !query.data);
  const openCollection = (guid: string) => router.push({ pathname: "/collection/[guid]", params: { guid } });

  return (
    <View style={{ gap: SPACING.xl }}>
      <StatGroup heading={t("business.listings.figures.heading")}>
        <StatTile
          icon="tag"
          tone="cards"
          label={t("business.listings.columns.notReady")}
          {...compactCount(readiness?.notReadyCardCount ?? 0)}
          secondaryHint={t("business.listings.figures.notReady")}
        />
        <StatTile
          icon="flag"
          tone="cards"
          label={t("business.listings.columns.ready")}
          {...compactCount(readyCardCount)}
          secondaryHint={t("business.listings.figures.ready")}
        />
        <StatTile
          icon="store"
          tone="value"
          label={t("business.listings.columns.listed")}
          {...compactCount(listedCardCount)}
          secondaryHint={t("business.listings.figures.listed", {
            formattedCount: recentlyListedCardCount.toLocaleString(i18n.language),
            hours: MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
          })}
          onPress={listedCardCount > 0 ? () => router.push(LISTED_CARDS_ROUTE) : undefined}
        />
        {showsPriceUpdates && priceUpdates.data ? (
          <StatTile
            icon="refresh"
            tone={priceUpdates.data.totalUpdateCount > 0 ? "attention" : undefined}
            label={t("business.listings.columns.pricesToSend")}
            {...compactCount(priceUpdates.data.totalUpdateCount)}
            secondaryHint={t("business.listings.figures.pricesToSend")}
            onPress={() => router.push({ pathname: PRICE_REVIEW_ROUTE, params: { view: PRICE_UPDATES_REVIEW_VIEW } })}
          />
        ) : null}
        {showsActivity && statuses ? (
          <StatTile
            icon="download"
            tone={takeDownCardCount > 0 ? "attention" : undefined}
            label={t("business.listings.columns.takeDown")}
            {...compactCount(takeDownCardCount)}
            secondaryHint={t("business.listings.figures.takeDown")}
            onPress={() => router.push(MARKETPLACES_SETTINGS_PATH)}
          />
        ) : null}
      </StatGroup>
      {failedQueries.length > 0 ? (
        <Callout
          tone="destructive"
          title={t("business.listings.partialLoadFailed")}
          action={
            <Button
              size="sm"
              variant="secondary"
              label={t("recovery.retry")}
              loading={failedQueries.some((query) => query.isFetching)}
              onPress={() => failedQueries.forEach((query) => void query.refetch())}
            />
          }
        />
      ) : null}
      {readyCardCount === 0 && listedCardCount === 0 && unmarkedCollection ? (
        <Callout
          tone="info"
          title={t("business.listings.nextStep.title")}
          description={t("business.listings.nextStep.description")}
          action={
            <Button
              size="sm"
              variant="secondary"
              label={t("business.listings.nextStep.action", { collection: unmarkedCollection.name })}
              onPress={() => openCollection(unmarkedCollection.guid)}
            />
          }
        />
      ) : null}
      {rows.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("business.listings.marketplaces.heading")} />
          <ListingMarketplaceRows rows={rows} canManage={canManage} canOpenSettings={showsActivity} />
          {showsActivity || listedCardCount > 0 ? (
            <ListGroup>
              {listedCardCount > 0 ? (
                <ListRow
                  icon="store"
                  title={t("business.listedCards.open")}
                  onPress={() => router.push(LISTED_CARDS_ROUTE)}
                />
              ) : null}
              {showsActivity ? (
                <ListRow
                  icon="adjust"
                  title={t("business.listings.marketplaces.settings")}
                  onPress={() => router.push(MARKETPLACES_SETTINGS_PATH)}
                />
              ) : null}
            </ListGroup>
          ) : null}
        </View>
      ) : null}
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("business.listings.collections.heading")} />
        <ListingCollectionRows collections={collections} onOpenCollection={openCollection} />
      </View>
    </View>
  );
}
