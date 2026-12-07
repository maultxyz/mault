import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import { publicLookingForQueryOptions } from "@/features/looking-for-list/api/looking-for-list";
import { PUBLIC_LOOKING_FOR_COLLAPSED_CARD_COUNT } from "@/lib/constants/looking-for-list";
import type { PublicLookingForStripProps } from "@/lib/interfaces/looking-for-list";
import { lookingForCardKey, lookingForCardSubtitle } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function PublicLookingForStrip({ source }: PublicLookingForStripProps) {
  const { t } = useTranslation("cards");
  const headingId = useId();
  const listId = useId();
  const [showsAllCards, setShowsAllCards] = useState(false);
  const { data: cards = [] } = useQuery(publicLookingForQueryOptions(source));

  if (cards.length === 0) return null;

  const canCollapse = cards.length > PUBLIC_LOOKING_FOR_COLLAPSED_CARD_COUNT;
  const shownCards = showsAllCards ? cards : cards.slice(0, PUBLIC_LOOKING_FOR_COLLAPSED_CARD_COUNT);

  return (
    <section
      aria-labelledby={headingId}
      className="mb-4 flex flex-col gap-2 rounded-card bg-card p-4 md:mb-2 md:p-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <h2 id={headingId} className="font-heading text-sm font-semibold">
            {t("lookingFor.heading")}
          </h2>
          <p className="text-xs text-foreground/70">
            {t("lookingFor.description", { count: cards.length })}
          </p>
        </div>
        {canCollapse && (
          <Button
            type="button"
            variant="outline"
            aria-expanded={showsAllCards}
            aria-controls={listId}
            onClick={() => setShowsAllCards((current) => !current)}
          >
            {showsAllCards
              ? t("lookingFor.showFewer")
              : t("lookingFor.showAll", { count: cards.length })}
          </Button>
        )}
      </div>
      <ul
        id={listId}
        aria-labelledby={headingId}
        className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:gap-2 lg:grid-cols-8"
      >
        {shownCards.map((card) => (
          <li key={lookingForCardKey(card)} className="flex min-w-0 flex-col gap-1">
            <span className="block aspect-[2.5/3.5] overflow-hidden rounded-lg">
              <CardImage src={card.imageUrl ?? undefined} alt="" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-xs font-semibold">{card.name}</span>
              <span className="truncate text-2xs text-foreground/70">
                {lookingForCardSubtitle(card)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
