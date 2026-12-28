import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import {
  publicLookingForOverviewQueryOptions,
  publicLookingForQueryOptions,
} from "@/features/looking-for-list/api/looking-for-list";
import type { LookingForOfferSuggestionsProps } from "@/lib/interfaces/looking-for-list";
import {
  lookingForCardKey,
  lookingForCardSubtitle,
  lookingForListedCount,
} from "@magic-vault/shared";
import { IconCheck, IconListSearch, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function LookingForOfferSuggestions({
  source,
  offeredCards,
  canAddMore,
  onAdd,
  onOpenFullList,
}: LookingForOfferSuggestionsProps) {
  const { t } = useTranslation("cards");
  const headingId = useId();
  const { data: overview, isError } = useQuery(publicLookingForOverviewQueryOptions(source));
  const usesFullList = overview?.usesFullList === true;
  const { data: firstCards = [] } = useQuery({
    ...publicLookingForQueryOptions(source),
    enabled: isError || overview?.usesFullList === false,
  });
  const cards = usesFullList ? overview.mostWanted : firstCards;
  const listedCount = usesFullList ? lookingForListedCount(overview.games) : 0;

  if (cards.length === 0 && listedCount === 0) return null;

  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-foreground/6 p-2.5 md:p-2">
      <div className="flex flex-col">
        <h4 id={headingId} className="text-control font-semibold">
          {t("lookingFor.heading")}
        </h4>
        <p className="text-xs text-foreground/70">{t("lookingFor.offerHint")}</p>
      </div>
      {cards.length > 0 && (
        <ul
          aria-labelledby={headingId}
          className="flex max-h-56 flex-col divide-y divide-border overflow-y-auto max-md:max-h-72"
        >
          {cards.map((card) => {
            const isOffered = offeredCards.some(
              (offered) => lookingForCardKey(offered) === lookingForCardKey(card),
            );
            return (
              <li key={lookingForCardKey(card)} className="flex items-center gap-2 py-1.5">
                <span className="aspect-[2.5/3.5] w-10 shrink-0 overflow-hidden rounded-sm md:w-8">
                  <CardImage src={card.imageUrl ?? undefined} alt="" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-control font-medium">{card.name}</span>
                  <span className="truncate text-xs text-foreground/70">
                    {lookingForCardSubtitle(card)}
                  </span>
                </div>
                {isOffered ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs text-foreground/70">
                    <IconCheck className="size-4" aria-hidden />
                    {t("lookingFor.inOffer")}
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!canAddMore}
                    aria-label={t("tradeOffers.addOfferedCard", { name: card.name })}
                    onClick={() => onAdd(card)}
                  >
                    <IconPlus />
                    {t("tradeOffers.add")}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {listedCount > 0 && (
        <Button type="button" variant="outline" className="self-start" onClick={onOpenFullList}>
          <IconListSearch />
          {t("lookingFor.openFullList", { count: listedCount + cards.length })}
        </Button>
      )}
    </div>
  );
}
