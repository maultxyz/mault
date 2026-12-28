import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useCardResultKeyboardNav } from "@/features/cards/api/use-card-result-keyboard-nav";
import { useCardSearch } from "@/features/cards/api/use-card-search";
import { useGameCardSearch } from "@/features/cards/api/use-game-card-search";
import { useCollectionCardSearchLanguage } from "@/features/cards/api/use-collection-card-search-language";
import { CardSearchLanguageSelect } from "@/features/cards/components/card-search-language-select";
import { CardSearchResultSkeletonGrid } from "@/features/cards/components/card-search-result-skeleton-grid";
import { CardSearchResultTile } from "@/features/cards/components/card-search-result-tile";
import { CardSearchSetSelect } from "@/features/cards/components/card-search-set-select";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  CARD_CORRECTION_INLINE_GRID_CLASS,
  CARD_SEARCH_ALL_SETS,
} from "@/lib/constants/cards";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import type { CardCorrectionSearchProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { IconLoader2, IconSearch } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cardSearchResultKey, DEFAULT_CARD_LANGUAGE } from "@magic-vault/shared";

export function CardCorrectionSearch({
  collectionGuid,
  gameKey,
  defaultLanguage = DEFAULT_CARD_LANGUAGE,
  initialQuery = "",
  inline = false,
  capturedImage,
  disabled = false,
  onSelect,
  onCancel,
}: CardCorrectionSearchProps) {
  const { t } = useTranslation("cards");
  const [query, setQuery] = useState(initialQuery);
  const [selectedSet, setSelectedSet] = useState<string>(CARD_SEARCH_ALL_SETS);
  const collectionLanguage = useCollectionCardSearchLanguage(collectionGuid);
  const [chosenLanguage, setChosenLanguage] = useState<string | null>(null);
  const searchesWholeGame = !!gameKey;
  const selectedLanguage =
    chosenLanguage ?? (searchesWholeGame ? defaultLanguage : collectionLanguage);
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const setCode = selectedSet !== CARD_SEARCH_ALL_SETS ? selectedSet : undefined;
  const collectionSearch = useCardSearch(
    searchesWholeGame ? "" : debouncedQuery,
    collectionGuid,
    setCode,
    selectedLanguage,
    { keepResultsWhileRefreshing: inline },
  );
  const gameSearch = useGameCardSearch(
    debouncedQuery,
    gameKey ?? null,
    selectedLanguage,
    setCode,
  );
  const {
    results,
    sets,
    totalCount,
    loading,
    hasMore,
    isLoadingMore,
    loadMore,
  } = searchesWholeGame ? gameSearch : collectionSearch;

  const { inputRef, gridRef, onInputKeyDown, onResultKeyDown } =
    useCardResultKeyboardNav({
      onSelect: (index, options) => {
        const card = results[index];
        if (card && !disabled) onSelect(card, options);
      },
      onCancel,
    });

  const resultGridClassName = inline
    ? CARD_CORRECTION_INLINE_GRID_CLASS
    : "grid-cols-3";

  const handleInputChange = (value: string) => {
    setQuery(value);
    setSelectedSet(CARD_SEARCH_ALL_SETS);
  };

  return (
    <>
      {capturedImage && (
        <div className="flex items-center gap-4">
          <div className="w-56 aspect-[2.5/3.5] rounded-lg overflow-hidden border shrink-0">
            {capturedImage}
          </div>
          <p className="text-sm text-foreground/70 leading-snug">
            {t("cardDetailPanel.searchForCorrectVersion")}
          </p>
        </div>
      )}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <IconSearch className="absolute left-2 top-1/2 -translate-y-1/2 size-3 text-foreground/70" />
          <Input
            aria-label={t("cardPicker.searchLabel")}
            placeholder={t("cardPicker.searchPlaceholder")}
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={onInputKeyDown}
            ref={inputRef}
            className="pl-7 max-md:pl-8"
            autoFocus={!inline}
          />
        </div>
        <CardSearchLanguageSelect
          value={selectedLanguage}
          includeAllLanguages={!searchesWholeGame}
          onChange={(language) => {
            setChosenLanguage(language);
            setSelectedSet(CARD_SEARCH_ALL_SETS);
          }}
        />
        <CardSearchSetSelect
          sets={sets}
          totalCount={totalCount}
          value={selectedSet}
          onChange={setSelectedSet}
        />
      </div>
      {(!inline || query.trim().length > 0) && (
        <ScrollArea
          className={cn(
            "overflow-y-auto border rounded-lg p-1 bg-muted/50",
            inline ? "max-h-[32rem]" : "flex-1 min-h-48",
          )}
        >
          {loading && (
            <CardSearchResultSkeletonGrid
              className={cn(resultGridClassName, "gap-1.5")}
            />
          )}
          {!loading && results.length === 0 && query.trim().length === 0 && (
            <p className="text-center text-sm text-foreground/70 py-8">
              {t("cardPicker.startTyping")}
            </p>
          )}
          {!loading && results.length === 0 && query.trim().length >= 2 && (
            <EmptyState
              size="compact"
              icon={IconSearch}
              title={t("cardPicker.noCardsFound")}
            />
          )}
          {!loading && results.length > 0 && (
            <div
              ref={gridRef}
              className={cn("grid gap-1.5", resultGridClassName)}
            >
              {results.map((card) => (
                <CardSearchResultTile
                  key={cardSearchResultKey(card)}
                  card={card}
                  disabled={disabled}
                  onKeyDown={onResultKeyDown}
                  onClick={(e) => onSelect(card, { stay: e.shiftKey })}
                />
              ))}
            </div>
          )}
          {!loading && hasMore && (
            <div className="flex justify-center py-2">
              <Button
                variant="outline"
                onClick={loadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore && <IconLoader2 className="animate-spin" />}
                {t("cardPicker.loadMore")}
              </Button>
            </div>
          )}
        </ScrollArea>
      )}
    </>
  );
}
