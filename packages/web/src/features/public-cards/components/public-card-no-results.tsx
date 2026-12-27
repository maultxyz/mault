import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { publicCardsPageQueryOptions } from "@/features/public-cards/api/public-cards";
import type { PublicCardNoResultsProps } from "@/lib/interfaces/public-cards";
import { DEFAULT_PUBLIC_CARD_SORT, EMPTY_PUBLIC_CARD_FILTERS } from "@magic-vault/shared";
import { IconSearch } from "@tabler/icons-react";
import { useQueries } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function PublicCardNoResults({
  source,
  search,
  games,
  shownGameKey,
  suggestsOtherGames,
  activeFilterCount,
  onClearFilters,
  onClearSearch,
  onChangeGame,
}: PublicCardNoResultsProps) {
  const { t } = useTranslation("cards");
  const otherGames =
    suggestsOtherGames && search ? games.filter((game) => game.key !== shownGameKey) : [];
  const matchCounts = useQueries({
    queries: otherGames.map((game) => ({
      ...publicCardsPageQueryOptions(source, {
        page: 1,
        pageSize: 1,
        sort: DEFAULT_PUBLIC_CARD_SORT,
        search,
        gameKey: game.key,
        filters: EMPTY_PUBLIC_CARD_FILTERS,
      }),
      placeholderData: undefined,
    })),
    combine: (results) => results.map((result) => result.data?.total ?? 0),
  });
  const gamesWithMatches = otherGames
    .map((game, index) => ({ ...game, matchCount: matchCounts[index] }))
    .filter((game) => game.matchCount > 0);

  return (
    <EmptyState
      icon={IconSearch}
      title={t("publicBrowse.noResults")}
      description={t("publicBrowse.noResultsHint")}
      action={
        <div className="flex flex-col items-center gap-4">
          <div className="flex flex-wrap justify-center gap-1.5">
            {activeFilterCount > 0 && (
              <Button type="button" onClick={onClearFilters}>
                {t("publicBrowse.clearFilters", { count: activeFilterCount })}
              </Button>
            )}
            {search && (
              <Button type="button" variant="outline" onClick={onClearSearch}>
                {t("publicBrowse.clearSearch")}
              </Button>
            )}
          </div>
          {gamesWithMatches.length > 0 && (
            <div className="flex flex-col items-center gap-2">
              <p role="status" className="text-xs text-foreground/70">
                {t("publicBrowse.otherGames")}
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {gamesWithMatches.map((game) => (
                  <Button
                    key={game.key}
                    type="button"
                    variant="outline"
                    onClick={() => onChangeGame(game.key)}
                  >
                    {t("publicBrowse.otherGameMatches", { name: game.name, count: game.matchCount })}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
