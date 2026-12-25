import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { catalogSearchGameKey, toTradeOfferCardOption, type LookingForCard } from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SearchInput } from "@/components/ui/search-input";
import { SelectField } from "@/components/ui/select-field";
import { lookingForCardSearchQueryOptions } from "@/features/looking-for/api/looking-for-list";
import { useCatalogGames } from "@/features/search/api/use-catalog-games";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { LOOKING_FOR_CARD_SEARCH_MIN_LENGTH } from "@/lib/constants/looking-for";
import type { LookingForCatalogSearchProps } from "@/lib/interfaces/looking-for";

export function LookingForCatalogSearch({ notice, renderCards }: LookingForCatalogSearchProps) {
  const { t } = useTranslation();
  const { catalogGames, isLoading: isLoadingGames } = useCatalogGames();
  const [selectedGameKey, setSelectedGameKey] = useState<string | null>(null);
  const [pickingGame, setPickingGame] = useState(false);
  const game =
    catalogGames.find((candidate) => catalogSearchGameKey(candidate) === selectedGameKey) ?? catalogGames[0] ?? null;
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const isSearching = debouncedSearch.length >= LOOKING_FOR_CARD_SEARCH_MIN_LENGTH;
  const results = useInfiniteQuery(lookingForCardSearchQueryOptions(game, debouncedSearch));
  const cards: LookingForCard[] =
    isSearching && game
      ? (results.data?.pages ?? []).flatMap((page) =>
          page.cards.map((card) => ({
            ...toTradeOfferCardOption(card, game.gameKey),
            lang: card.lang ?? game.lang,
          })),
        )
      : [];

  if (isLoadingGames) return <ListSkeleton rows={5} leading="thumbnail" hasSubtitle hasTrailing={false} />;
  if (!game) return <EmptyState icon="search" title={t("lookingFor.picker.noGames")} />;
  return (
    <>
      <SelectField
        label={t("lookingFor.picker.gameLabel")}
        value={game.gameName}
        placeholder={t("lookingFor.picker.gameLabel")}
        onPress={() => setPickingGame(true)}
      />
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder={t("lookingFor.picker.search")}
        accessibilityLabel={t("lookingFor.picker.search")}
      />
      {notice}
      {!isSearching ? (
        <EmptyState icon="search" title={t("lookingFor.picker.hint")} />
      ) : results.isLoading ? (
        <ListSkeleton rows={5} leading="thumbnail" hasSubtitle hasTrailing={false} />
      ) : results.isError && cards.length === 0 ? (
        <QueryErrorState
          title={t("lookingFor.picker.loadFailed")}
          error={results.error}
          onRetry={() => void results.refetch()}
          isRetrying={results.isFetching}
        />
      ) : cards.length === 0 ? (
        <EmptyState icon="search" title={t("lookingFor.picker.noCards")} />
      ) : (
        renderCards(cards)
      )}
      {isSearching && results.hasNextPage ? (
        <Button
          variant="secondary"
          label={t("lookingFor.picker.loadMore")}
          loading={results.isFetchingNextPage}
          onPress={() => void results.fetchNextPage()}
        />
      ) : null}
      <OptionSheet
        visible={pickingGame}
        title={t("lookingFor.picker.gameLabel")}
        options={catalogGames.map((candidate) => ({
          value: catalogSearchGameKey(candidate),
          label: candidate.gameName,
        }))}
        selected={[catalogSearchGameKey(game)]}
        onSelect={(gameKey) => {
          setSelectedGameKey(gameKey);
          setPickingGame(false);
        }}
        onClose={() => setPickingGame(false)}
      />
    </>
  );
}
