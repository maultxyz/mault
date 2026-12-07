import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGameCardSearch } from "@/features/cards/api/use-game-card-search";
import { CardSearchResultSkeletonGrid } from "@/features/cards/components/card-search-result-skeleton-grid";
import { CardSearchResultTile } from "@/features/cards/components/card-search-result-tile";
import { CardSearchSetSelect } from "@/features/cards/components/card-search-set-select";
import { gameCoverageQueryOptions } from "@/features/games/api/games";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { CARD_SEARCH_ALL_SETS } from "@/lib/constants/cards";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import { CATALOG_SEARCH_MIN_QUERY_LENGTH } from "@magic-vault/shared";
import { IconLoader2, IconSearch } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CardLookup() {
  const { t } = useTranslation("health");
  const { data: coverage = [] } = useQuery(gameCoverageQueryOptions);
  const games = coverage.filter((game) => game.cardCount > 0);
  const [gameKey, setGameKey] = useState<string | null>(null);
  const [lang, setLang] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedSet, setSelectedSet] = useState<string>(CARD_SEARCH_ALL_SETS);
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  const game = games.find((g) => g.key === gameKey) ?? games[0];
  const languages = game?.languages.length ? game.languages : ["en"];
  const activeLang = lang && languages.includes(lang) ? lang : languages[0];
  const {
    results,
    sets,
    totalCount,
    loading,
    hasMore,
    isLoadingMore,
    loadMore,
  } = useGameCardSearch(
    debouncedQuery,
    game?.key ?? null,
    activeLang,
    selectedSet !== CARD_SEARCH_ALL_SETS ? selectedSet : undefined,
  );
  const isQueryReady = debouncedQuery.trim().length >= CATALOG_SEARCH_MIN_QUERY_LENGTH;

  return (
    <div className="flex flex-col gap-3 md:gap-2">
      <div className="flex flex-wrap gap-2">
        <Select
          value={game?.key ?? null}
          onValueChange={(value) => {
            setGameKey(value);
            setSelectedSet(CARD_SEARCH_ALL_SETS);
          }}
        >
          <SelectTrigger className="w-44" aria-label={t("cardLookup.game")}>
            <SelectValue>{game?.name ?? t("cardLookup.noGames")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {games.map((g) => (
              <SelectItem key={g.key} value={g.key}>
                {g.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {languages.length > 1 && (
          <Select
            value={activeLang}
            onValueChange={(value) => {
              setLang(value);
              setSelectedSet(CARD_SEARCH_ALL_SETS);
            }}
          >
            <SelectTrigger
              className="w-36"
              aria-label={t("cardLookup.language")}
            >
              <SelectValue>
                {LANGUAGE_LABELS[activeLang] ?? activeLang}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {languages.map((l) => (
                <SelectItem key={l} value={l}>
                  {LANGUAGE_LABELS[l] ?? l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className="relative min-w-48 flex-1">
          <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 max-md:left-3 size-4 -translate-y-1/2 text-foreground/70" />
          <Input
            type="search"
            placeholder={t("cardLookup.searchPlaceholder")}
            aria-label={t("cardLookup.searchPlaceholder")}
            value={query}
            disabled={!game}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedSet(CARD_SEARCH_ALL_SETS);
            }}
            className="pl-8 max-md:pl-10"
          />
        </div>
        <CardSearchSetSelect
          sets={sets}
          totalCount={totalCount}
          value={selectedSet}
          onChange={setSelectedSet}
        />
      </div>

      {isQueryReady && (
        <div className="rounded-lg bg-foreground/6 p-2">
          {loading && <CardSearchResultSkeletonGrid />}
          {!loading && results.length === 0 && (
            <p className="py-8 text-center text-sm text-foreground/70">
              {t("cardLookup.noResults")}
            </p>
          )}
          {!loading && results.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {results.map((card) => (
                <CardSearchResultTile key={card.id} card={card} />
              ))}
            </div>
          )}
          {!loading && hasMore && (
            <div className="flex justify-center pt-3">
              <Button
                variant="outline"
                onClick={loadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore && <IconLoader2 className="animate-spin" />}
                {t("cardLookup.loadMore")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
