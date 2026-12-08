import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import {
  LOOKING_FOR_CARDS_MAX,
  catalogSearchGameKey,
  lookingForCardKey,
  lookingForCardSubtitle,
  toTradeOfferCardOption,
  type LookingForCard,
} from "@magic-vault/shared";
import { CardRow } from "@/components/cards/card-row";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SearchInput } from "@/components/ui/search-input";
import { SelectField } from "@/components/ui/select-field";
import { lookingForCardSearchQueryOptions } from "@/features/looking-for/api/looking-for-list";
import { useLookingForPick } from "@/features/looking-for/api/use-looking-for-pick";
import { toggleLookingForCard } from "@/features/looking-for/lib/looking-for-pick";
import { useCatalogGames } from "@/features/search/api/use-catalog-games";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { LOOKING_FOR_CARD_SEARCH_MIN_LENGTH } from "@/lib/constants/looking-for";

export default function LookingForCardPickerScreen() {
  const { t } = useTranslation();
  const pick = useLookingForPick();
  const { showToast } = useToast();
  const { catalogGames, isLoading: isLoadingGames } = useCatalogGames();
  const [selectedGameKey, setSelectedGameKey] = useState<string | null>(null);
  const [pickingGame, setPickingGame] = useState(false);
  const game =
    catalogGames.find((candidate) => catalogSearchGameKey(candidate) === selectedGameKey) ?? catalogGames[0] ?? null;
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const isSearching = debouncedSearch.length >= LOOKING_FOR_CARD_SEARCH_MIN_LENGTH;
  const results = useInfiniteQuery(lookingForCardSearchQueryOptions(game, debouncedSearch));
  const options: LookingForCard[] =
    isSearching && game
      ? (results.data?.pages ?? []).flatMap((page) =>
          page.cards.map((card) => ({
            ...toTradeOfferCardOption(card, game.gameKey),
            lang: card.lang ?? game.lang,
          })),
        )
      : [];
  const pickedKeys = new Set(pick.cards.map(lookingForCardKey));
  const isFull = pick.cards.length >= LOOKING_FOR_CARDS_MAX;

  const toggle = (card: LookingForCard) => {
    const isPicked = pickedKeys.has(lookingForCardKey(card));
    if (!isPicked && isFull) {
      const limitMessage = t("lookingFor.picker.limitReached", { max: LOOKING_FOR_CARDS_MAX });
      AccessibilityInfo.announceForAccessibility(limitMessage);
      showToast({ message: limitMessage });
      return;
    }
    toggleLookingForCard(card);
    AccessibilityInfo.announceForAccessibility(
      t(isPicked ? "lookingFor.picker.removed" : "lookingFor.picker.added", { name: card.name }),
    );
  };

  return (
    <Screen
      header={
        <PageHeader
          title={t("lookingFor.picker.title")}
          subtitle={t("lookingFor.cards.count", { selected: pick.cards.length, max: LOOKING_FOR_CARDS_MAX })}
          onBack={() => router.back()}
        />
      }
      footer={<Button size="lg" label={t("common.done")} onPress={() => router.back()} />}
    >
      {isLoadingGames ? (
        <ListSkeleton rows={5} leading="thumbnail" hasSubtitle hasTrailing={false} />
      ) : !game ? (
        <EmptyState icon="search" title={t("lookingFor.picker.noGames")} />
      ) : (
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
          {isFull ? (
            <Callout tone="info" title={t("lookingFor.picker.limitReached", { max: LOOKING_FOR_CARDS_MAX })} />
          ) : null}
          {!isSearching ? (
            <EmptyState icon="search" title={t("lookingFor.picker.hint")} />
          ) : results.isLoading ? (
            <ListSkeleton rows={5} leading="thumbnail" hasSubtitle hasTrailing={false} />
          ) : results.isError && options.length === 0 ? (
            <QueryErrorState
              title={t("lookingFor.picker.loadFailed")}
              error={results.error}
              onRetry={() => void results.refetch()}
              isRetrying={results.isFetching}
            />
          ) : options.length === 0 ? (
            <EmptyState icon="search" title={t("lookingFor.picker.noCards")} />
          ) : (
            <ListGroup>
              {options.map((card) => (
                <CardRow
                  key={lookingForCardKey(card)}
                  name={card.name}
                  subtitle={lookingForCardSubtitle(card)}
                  imageUrl={card.imageUrl}
                  checked={pickedKeys.has(lookingForCardKey(card))}
                  onPress={() => toggle(card)}
                />
              ))}
            </ListGroup>
          )}
          {isSearching && results.hasNextPage ? (
            <Button
              variant="secondary"
              label={t("lookingFor.picker.loadMore")}
              loading={results.isFetchingNextPage}
              onPress={() => void results.fetchNextPage()}
            />
          ) : null}
        </>
      )}
      <OptionSheet
        visible={pickingGame}
        title={t("lookingFor.picker.gameLabel")}
        options={catalogGames.map((candidate) => ({
          value: catalogSearchGameKey(candidate),
          label: candidate.gameName,
        }))}
        selected={game ? [catalogSearchGameKey(game)] : []}
        onSelect={(gameKey) => {
          setSelectedGameKey(gameKey);
          setPickingGame(false);
        }}
        onClose={() => setPickingGame(false)}
      />
    </Screen>
  );
}
