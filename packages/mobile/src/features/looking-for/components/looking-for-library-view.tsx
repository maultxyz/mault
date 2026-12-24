import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  DEFAULT_LOOKING_FOR_CARDS_REQUEST,
  LOOKING_FOR_MOST_WANTED_MAX,
  MISSING_PRICE_TEXT,
  lookingForCardKey,
  lookingForCardSubtitle,
  lookingForListedCount,
  type LookingForManagedCard,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import {
  lookingForCardsQueryOptions,
  lookingForOverviewQueryOptions,
} from "@/features/looking-for/api/looking-for-list";
import { useLookingForChanges } from "@/features/looking-for/api/use-looking-for-changes";
import { LookingForCardActionsSheet } from "@/features/looking-for/components/looking-for-card-actions-sheet";
import { LookingForListFilterFields } from "@/features/looking-for/components/looking-for-list-filter-fields";
import { LookingForMostWantedGrid } from "@/features/looking-for/components/looking-for-most-wanted-grid";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import {
  LOOKING_FOR_ADD_PATH,
  LOOKING_FOR_IMPORT_PATH,
  LOOKING_FOR_SKELETON_ROWS,
} from "@/lib/constants/looking-for";
import { SPACING } from "@/lib/constants/theme";
import type { LibraryViewProps } from "@/lib/interfaces/library";
import type { LookingForListFilters } from "@/lib/interfaces/looking-for";

export function LookingForLibraryView({ title, viewSwitcher }: LibraryViewProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const { format } = usePricing();
  const [filters, setFilters] = useState<LookingForListFilters>({
    search: DEFAULT_LOOKING_FOR_CARDS_REQUEST.search,
    gameKey: DEFAULT_LOOKING_FOR_CARDS_REQUEST.gameKey,
    sort: DEFAULT_LOOKING_FOR_CARDS_REQUEST.sort,
  });
  const [openCard, setOpenCard] = useState<LookingForManagedCard | null>(null);
  const overviewQuery = useQuery(lookingForOverviewQueryOptions(orgId));
  const cardsQuery = useInfiniteQuery(lookingForCardsQueryOptions(orgId, filters));
  const changes = useLookingForChanges();
  const overview = overviewQuery.data;
  const canEdit = overview?.canEdit ?? false;
  const mostWanted = overview?.mostWanted ?? [];
  const listedCount = overview ? lookingForListedCount(overview.games) : 0;
  const cards = cardsQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const isFiltered = filters.search !== "" || filters.gameKey !== null;
  const openAddCards = () => router.push(LOOKING_FOR_ADD_PATH);
  const failedQuery = overviewQuery.isError && !overview ? overviewQuery : cardsQuery.isError && !cardsQuery.data ? cardsQuery : null;

  return (
    <Screen
      onRefresh={() => Promise.all([overviewQuery.refetch(), cardsQuery.refetch()])}
      header={
        <PageHeader
          title={title}
          subtitle={t("lookingFor.manage.subtitle")}
          actions={
            canEdit ? (
              <>
                <IconButton
                  icon="upload"
                  accessibilityLabel={t("lookingFor.import.button")}
                  onPress={() => router.push(LOOKING_FOR_IMPORT_PATH)}
                />
                <IconButton icon="plus" accessibilityLabel={t("lookingFor.cards.add")} onPress={openAddCards} />
              </>
            ) : undefined
          }
        >
          {viewSwitcher}
        </PageHeader>
      }
    >
      {failedQuery ? (
        <QueryErrorState
          title={t("lookingFor.manage.loadFailed")}
          error={failedQuery.error}
          onRetry={() => void failedQuery.refetch()}
          isRetrying={failedQuery.isFetching}
        />
      ) : !overview ? (
        <ListSkeleton rows={LOOKING_FOR_SKELETON_ROWS} leading="thumbnail" hasSubtitle />
      ) : (
        <>
          {!canEdit ? <Callout tone="info" title={t("lookingFor.managersOnly")} /> : null}
          <View style={{ gap: SPACING.sm }}>
            <SectionHeader
              title={t("lookingFor.mostWanted")}
              action={
                <AppText size="xs" tone="secondary">
                  {t("lookingFor.cards.count", { selected: mostWanted.length, max: LOOKING_FOR_MOST_WANTED_MAX })}
                </AppText>
              }
            />
            <AppText size="xs" tone="secondary">
              {t(
                mostWanted.length > 0 || !canEdit
                  ? "lookingFor.manage.mostWantedDescription"
                  : "lookingFor.manage.mostWantedEmptyHint",
                { max: LOOKING_FOR_MOST_WANTED_MAX },
              )}
            </AppText>
            <LookingForMostWantedGrid cards={mostWanted} onPressCard={canEdit ? setOpenCard : undefined} />
          </View>
          <View style={{ gap: SPACING.sm }}>
            <SectionHeader
              title={t("lookingFor.list.heading")}
              action={
                <AppText size="xs" tone="secondary">
                  {t("lookingFor.list.count", { count: listedCount })}
                </AppText>
              }
            />
            <AppText size="xs" tone="secondary">
              {t("lookingFor.manage.listDescription")}
            </AppText>
            {listedCount > 0 || isFiltered ? (
              <LookingForListFilterFields filters={filters} games={overview.games} onChange={setFilters} />
            ) : null}
            {cardsQuery.isLoading ? (
              <ListSkeleton rows={LOOKING_FOR_SKELETON_ROWS} leading="thumbnail" hasSubtitle />
            ) : cards.length === 0 ? (
              <View accessibilityLiveRegion="polite">
                <EmptyState
                  icon="search"
                  title={t(isFiltered ? "lookingFor.picker.noCards" : "lookingFor.manage.listEmpty")}
                  action={
                    canEdit && !isFiltered ? (
                      <Button icon="plus" label={t("lookingFor.cards.add")} onPress={openAddCards} />
                    ) : undefined
                  }
                />
              </View>
            ) : (
              <ListGroup>
                {cards.map((card) => (
                  <TradeCardRow
                    key={lookingForCardKey(card)}
                    name={card.name}
                    subtitle={lookingForCardSubtitle(card)}
                    imageUrl={card.imageUrl}
                    value={card.marketPrice === null ? MISSING_PRICE_TEXT : format(card.marketPrice)}
                    valueAccessibilityLabel={card.marketPrice === null ? t("trade.noPrice") : undefined}
                    accessibilityHint={canEdit ? t("lookingFor.manage.actionsHint") : undefined}
                    onPress={canEdit ? () => setOpenCard(card) : undefined}
                  />
                ))}
              </ListGroup>
            )}
            {cardsQuery.hasNextPage ? (
              <Button
                variant="secondary"
                label={t("lookingFor.picker.loadMore")}
                loading={cardsQuery.isFetchingNextPage}
                onPress={() => void cardsQuery.fetchNextPage()}
              />
            ) : null}
          </View>
        </>
      )}
      <LookingForCardActionsSheet
        card={openCard}
        mostWanted={mostWanted}
        onChangeMostWanted={changes.changeMostWanted}
        onRemove={changes.remove}
        onClose={() => setOpenCard(null)}
      />
    </Screen>
  );
}
