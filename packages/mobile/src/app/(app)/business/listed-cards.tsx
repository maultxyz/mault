import {
  formatPriceInCurrency,
  LISTED_CARD_SORTS,
  marketplaceByKey,
  MISSING_PRICE_TEXT,
  type ListedCardSort,
  type MarketplaceKey,
} from "@magic-vault/shared";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SelectField } from "@/components/ui/select-field";
import { businessOverviewQueryOptions, listedCardsQueryOptions } from "@/features/business/api/business";
import { useReleasedMarketplaces } from "@/features/business/api/use-marketplace-listings-enabled";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import {
  BUSINESS_LIST_SEARCH_DEBOUNCE_MS,
  BUSINESS_QUERY_KEY,
  LISTED_CARDS_FILTER_ALL,
  LISTED_CARDS_SKELETON_ROW_COUNT,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { ListedCardRowProps, ListedCardsFilterSheet } from "@/lib/interfaces/business";

function ListedCardRow({ card, currency }: ListedCardRowProps) {
  const { t } = useTranslation();
  const printing = [
    card.setName,
    card.collectorNumber ? `#${card.collectorNumber}` : null,
    card.condition ? t(`cardDetail.conditions.${card.condition}`) : null,
    card.isFoil ? (card.foilType ?? t("cards.foil")) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const place = [card.collectionName, card.locationName].filter(Boolean).join(" · ");
  const listings = card.listings
    .map(({ marketplace, sentPrice }) =>
      [
        marketplaceByKey(marketplace)?.name ?? marketplace,
        sentPrice === null ? null : formatPriceInCurrency(sentPrice, currency),
      ]
        .filter(Boolean)
        .join(" "),
    )
    .join(" · ");
  return (
    <ListRow
      leading={<CardThumbnail imageUrl={card.imageUrl} />}
      title={card.name}
      subtitle={[printing, place, listings].join("\n")}
      subtitleNumberOfLines={4}
      onPress={() =>
        router.push({ pathname: "/card/[scanId]", params: { scanId: card.scanId, guid: card.collectionGuid } })
      }
      right={
        <AppText
          weight="semibold"
          numberOfLines={1}
          accessibilityLabel={card.sellPrice === null ? t("trade.noPrice") : undefined}
        >
          {card.sellPrice === null ? MISSING_PRICE_TEXT : formatPriceInCurrency(card.sellPrice, currency)}
        </AppText>
      }
    />
  );
}

export default function ListedCardsScreen() {
  const { t, i18n } = useTranslation();
  const params = useLocalSearchParams<{ marketplace?: string; collection?: string }>();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const marketplaces = useReleasedMarketplaces();
  const overview = useQuery(businessOverviewQueryOptions(orgId));
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const [marketplace, setMarketplace] = useState<MarketplaceKey | null>(
    () => marketplaceByKey(params.marketplace)?.key ?? null,
  );
  const [collectionGuid, setCollectionGuid] = useState<string | null>(params.collection || null);
  const [sort, setSort] = useState<ListedCardSort>(LISTED_CARD_SORTS[0]);
  const [openSheet, setOpenSheet] = useState<ListedCardsFilterSheet | null>(null);
  const listedCards = useInfiniteQuery(
    listedCardsQueryOptions(orgId, { search: debouncedSearch, marketplace, collectionGuid, sort }),
  );
  const collections = (overview.data?.listingReadiness?.collections ?? []).filter(
    ({ guid, listedCardCount }) => listedCardCount > 0 || guid === collectionGuid,
  );
  const firstPage = listedCards.data?.pages[0];
  const cards = listedCards.data?.pages.flatMap((page) => page.cards) ?? [];
  const isFiltered = debouncedSearch !== "" || marketplace !== null || collectionGuid !== null;
  const closeSheet = () => setOpenSheet(null);
  const clearFilters = () => {
    setSearch("");
    setMarketplace(null);
    setCollectionGuid(null);
  };
  return (
    <Screen
      onRefresh={() => queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY })}
      header={
        <PageHeader
          title={t("business.listedCards.title")}
          subtitle={t("business.listedCards.description")}
          onBack={() => router.back()}
        />
      }
    >
      <View style={{ gap: SPACING.sm }}>
        <BusinessListSearch
          value={search}
          onChange={setSearch}
          placeholder={t("business.listedCards.searchPlaceholder")}
        />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
          <SelectField
            accessibilityLabel={t("business.listedCards.filters.marketplace")}
            value={marketplaceByKey(marketplace)?.name ?? null}
            placeholder={t("business.listedCards.filters.allMarketplaces")}
            onPress={() => setOpenSheet("marketplace")}
          />
          <SelectField
            accessibilityLabel={t("business.listedCards.filters.collection")}
            value={collections.find(({ guid }) => guid === collectionGuid)?.name ?? null}
            placeholder={t("business.listedCards.filters.allCollections")}
            onPress={() => setOpenSheet("collection")}
          />
        </View>
        <SelectField
          accessibilityLabel={t("business.listedCards.sort.label")}
          value={t(`business.listedCards.sort.${sort}`)}
          placeholder={t("business.listedCards.sort.label")}
          onPress={() => setOpenSheet("sort")}
        />
      </View>
      {listedCards.isPending ? (
        <ListSkeleton rows={LISTED_CARDS_SKELETON_ROW_COUNT} leading="thumbnail" hasSubtitle subtitleLines={2} />
      ) : !firstPage ? (
        <QueryErrorState
          title={t("business.loadFailed")}
          error={listedCards.error}
          onRetry={() => void listedCards.refetch()}
          isRetrying={listedCards.isRefetching}
        />
      ) : cards.length === 0 ? (
        <EmptyState
          icon={isFiltered ? "search" : "store"}
          title={t(isFiltered ? "business.search.noResultsTitle" : "business.listedCards.empty.title")}
          description={t(isFiltered ? "business.listedCards.empty.filtered" : "business.listedCards.empty.description")}
          action={
            isFiltered ? (
              <Button
                variant="secondary"
                label={t("business.listedCards.empty.clearFilters")}
                onPress={clearFilters}
              />
            ) : undefined
          }
        />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
            {t("business.listedCards.total", {
              count: firstPage.total,
              formattedCount: firstPage.total.toLocaleString(i18n.language),
            })}
          </AppText>
          <ListGroup>
            {cards.map((card) => (
              <ListedCardRow key={card.scanId} card={card} currency={firstPage.currency} />
            ))}
          </ListGroup>
          {listedCards.hasNextPage ? (
            <Button
              variant="secondary"
              label={t("business.showMore")}
              loading={listedCards.isFetchingNextPage}
              onPress={() => void listedCards.fetchNextPage()}
            />
          ) : null}
        </View>
      )}
      <OptionSheet
        visible={openSheet === "marketplace"}
        title={t("business.listedCards.filters.marketplace")}
        options={[
          { value: LISTED_CARDS_FILTER_ALL, label: t("business.listedCards.filters.allMarketplaces") },
          ...marketplaces.map(({ key, name }) => ({ value: key, label: name })),
        ]}
        selected={[marketplace ?? LISTED_CARDS_FILTER_ALL]}
        onSelect={(value) => {
          setMarketplace(marketplaceByKey(value)?.key ?? null);
          closeSheet();
        }}
        onClose={closeSheet}
      />
      <OptionSheet
        visible={openSheet === "collection"}
        title={t("business.listedCards.filters.collection")}
        options={[
          { value: LISTED_CARDS_FILTER_ALL, label: t("business.listedCards.filters.allCollections") },
          ...collections.map(({ guid, name }) => ({ value: guid, label: name })),
        ]}
        selected={[collectionGuid ?? LISTED_CARDS_FILTER_ALL]}
        onSelect={(value) => {
          setCollectionGuid(value === LISTED_CARDS_FILTER_ALL ? null : value);
          closeSheet();
        }}
        onClose={closeSheet}
      />
      <OptionSheet
        visible={openSheet === "sort"}
        title={t("business.listedCards.sort.label")}
        options={LISTED_CARD_SORTS.map((value) => ({ value, label: t(`business.listedCards.sort.${value}`) }))}
        selected={[sort]}
        onSelect={(value) => {
          setSort(LISTED_CARD_SORTS.find((candidate) => candidate === value) ?? LISTED_CARD_SORTS[0]);
          closeSheet();
        }}
        onClose={closeSheet}
      />
    </Screen>
  );
}
