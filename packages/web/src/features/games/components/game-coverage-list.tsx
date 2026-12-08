import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { EmptyState } from "@/components/empty-state";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { gameCoverageQueryOptions } from "@/features/games/api/games";
import { IconCards } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { appLocale } from "@/lib/format";

export function GameCoverageList() {
  const { t } = useTranslation("games");
  const { data: coverage = [], isLoading } = useQuery(gameCoverageQueryOptions);

  return (
    <div className="divide-y divide-border">
      {isLoading && (
        <SkeletonStatus className="divide-y divide-border">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2.5">
              <div className="flex flex-1 flex-col">
                <div className="flex h-5 items-center">
                  <Skeleton className="h-3.5 w-32" />
                </div>
                <div className="flex h-4 items-center">
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <div className="flex h-5 items-center">
                  <Skeleton className="h-3.5 w-16" />
                </div>
                <div className="flex h-4 items-center">
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            </div>
          ))}
        </SkeletonStatus>
      )}

      {!isLoading && coverage.length === 0 && (
        <EmptyState
          icon={IconCards}
          title={t("noGamesConfigured")}
        />
      )}

      {coverage.map((game) => (
        <div key={game.guid} className="flex items-center gap-3 px-4 py-2.5">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium truncate">{game.name}</p>
              {!game.isActive && (
                <Badge variant="outline">{t("inactive")}</Badge>
              )}
            </div>
            {game.languages.length > 0 && (
              <p className="text-xs text-foreground/70 truncate">
                {game.languages
                  .map((lang) => LANGUAGE_LABELS[lang] ?? lang)
                  .join(", ")}
              </p>
            )}
          </div>
          <div className="text-right shrink-0">
            <p className="text-sm font-semibold tabular-nums">
              {t("gameCoverage.cardCount", { count: game.cardCount })}
            </p>
            {game.lastUpdated && (
              <p className="text-xs text-foreground/70">
                {t("gameCoverage.lastUpdated", {
                  date: new Date(game.lastUpdated).toLocaleDateString(appLocale()),
                })}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
