import { CardImage } from "@/components/card-image";
import type { PublicLookingForPanelProps } from "@/lib/interfaces/looking-for-list";
import { lookingForCardKey, lookingForCardSubtitle } from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function PublicLookingForPanel({ cards }: PublicLookingForPanelProps) {
  const { t } = useTranslation("cards");
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 md:gap-2">
      <div className="flex flex-col">
        <h2 id={headingId} className="font-heading text-sm font-semibold">
          {t("lookingFor.heading")}
        </h2>
        <p className="text-xs text-foreground/70">
          {t("lookingFor.description", { count: cards.length })}
        </p>
      </div>
      <ol
        aria-labelledby={headingId}
        className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 md:gap-2 xl:grid-cols-8"
      >
        {cards.map((card) => (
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
      </ol>
    </section>
  );
}
