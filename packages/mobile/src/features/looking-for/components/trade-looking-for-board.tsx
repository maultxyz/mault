import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import {
  DEFAULT_CARD_CONDITION,
  DEFAULT_LOOKING_FOR_CARDS_REQUEST,
  lookingForCardKey,
  lookingForCardSubtitle,
  lookingForListedCount,
  type LookingForListCard,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SectionHeader } from "@/components/ui/section-header";
import { tradeLinkLookingForCardsQueryOptions } from "@/features/looking-for/api/looking-for-list";
import { LookingForListFilterFields } from "@/features/looking-for/components/looking-for-list-filter-fields";
import { LookingForMostWantedGrid } from "@/features/looking-for/components/looking-for-most-wanted-grid";
import { useTradeDraft } from "@/features/trade-offers/api/use-trade-draft";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { addOfferedCard, removeOfferedCard } from "@/features/trade-offers/lib/trade-draft";
import { LOOKING_FOR_SKELETON_ROWS } from "@/lib/constants/looking-for";
import { SPACING } from "@/lib/constants/theme";
import type { LookingForListFilters, TradeLookingForBoardProps } from "@/lib/interfaces/looking-for";

export function TradeLookingForBoard({ link, overview }: TradeLookingForBoardProps) {
  const { t } = useTranslation();
  const draft = useTradeDraft();
  const [filters, setFilters] = useState<LookingForListFilters>({
    search: DEFAULT_LOOKING_FOR_CARDS_REQUEST.search,
    gameKey: DEFAULT_LOOKING_FOR_CARDS_REQUEST.gameKey,
    sort: DEFAULT_LOOKING_FOR_CARDS_REQUEST.sort,
  });
  const listedCount = lookingForListedCount(overview.games);
  const cardsQuery = useInfiniteQuery({
    ...tradeLinkLookingForCardsQueryOptions(link, filters),
    enabled: listedCount > 0,
  });
  const cards = cardsQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const offeredKeys = new Set(draft.offered.map(lookingForCardKey));
  const isOffered = (card: LookingForListCard) => offeredKeys.has(lookingForCardKey(card));

  const toggleOffered = (card: LookingForListCard) => {
    if (isOffered(card)) {
      for (const entry of draft.offered) {
        if (lookingForCardKey(entry) === lookingForCardKey(card)) removeOfferedCard(entry.key);
      }
      AccessibilityInfo.announceForAccessibility(t("lookingFor.guest.removedFromOffer", { name: card.name }));
      return;
    }
    addOfferedCard({
      gameKey: card.gameKey,
      lang: card.lang,
      cardId: card.cardId,
      name: card.name,
      setCode: card.setCode,
      setName: card.setName,
      collectorNumber: card.collectorNumber,
      imageUrl: card.imageUrl,
      condition: DEFAULT_CARD_CONDITION,
      isFoil: false,
    });
    AccessibilityInfo.announceForAccessibility(t("lookingFor.guest.addedToOffer", { name: card.name }));
  };

  return (
    <>
      <AppText size="sm" tone="secondary">
        {t("lookingFor.guest.tapDescription")}
      </AppText>
      {overview.mostWanted.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("lookingFor.mostWanted")} />
          <LookingForMostWantedGrid cards={overview.mostWanted} isSelected={isOffered} onPressCard={toggleOffered} />
        </View>
      ) : null}
      {listedCount > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader
            title={t(overview.mostWanted.length > 0 ? "lookingFor.list.heading" : "lookingFor.guest.title")}
            action={
              <AppText size="xs" tone="secondary">
                {t("lookingFor.list.count", { count: listedCount })}
              </AppText>
            }
          />
          <LookingForListFilterFields filters={filters} games={overview.games} onChange={setFilters} />
          {cardsQuery.isLoading ? (
            <ListSkeleton rows={LOOKING_FOR_SKELETON_ROWS} leading="thumbnail" hasSubtitle hasTrailing={false} />
          ) : cardsQuery.isError && !cardsQuery.data ? (
            <QueryErrorState
              title={t("lookingFor.manage.loadFailed")}
              error={cardsQuery.error}
              onRetry={() => void cardsQuery.refetch()}
              isRetrying={cardsQuery.isFetching}
            />
          ) : cards.length === 0 ? (
            <View accessibilityLiveRegion="polite">
              <EmptyState icon="search" title={t("lookingFor.picker.noCards")} />
            </View>
          ) : (
            <ListGroup>
              {cards.map((card) => (
                <TradeCardRow
                  key={lookingForCardKey(card)}
                  name={card.name}
                  subtitle={lookingForCardSubtitle(card)}
                  imageUrl={card.imageUrl}
                  selected={isOffered(card)}
                  accessibilityHint={t(isOffered(card) ? "trade.tapToRemove" : "trade.tapToAdd")}
                  onPress={() => toggleOffered(card)}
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
      ) : null}
    </>
  );
}
