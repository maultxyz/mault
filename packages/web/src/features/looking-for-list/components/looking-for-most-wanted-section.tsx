import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { LookingForMostWantedTile } from "@/features/looking-for-list/components/looking-for-most-wanted-tile";
import { moveListItem } from "@/features/org-profile/lib/org-profile-form";
import { LOOKING_FOR_MOST_WANTED_GRID_CLASS } from "@/lib/constants/looking-for-list";
import type { LookingForMostWantedSectionProps } from "@/lib/interfaces/looking-for-list";
import {
  LOOKING_FOR_MOST_WANTED_MAX,
  lookingForCardKey,
  withoutLookingForCards,
} from "@magic-vault/shared";
import { IconArrowLeft, IconArrowRight, IconPlus, IconStar, IconStarOff } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function LookingForMostWantedSection({
  cards,
  canEdit,
  onChange,
  onAddCards,
}: LookingForMostWantedSectionProps) {
  const { t } = useTranslation("cards");
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 md:gap-2">
      <div className="flex flex-col">
        <h2 id={headingId} className="flex items-baseline gap-2 font-heading text-sm font-semibold">
          {t("lookingFor.mostWanted")}
          <span className="text-xs font-normal text-foreground/70 tabular-nums">
            {t("lookingFor.manage.mostWantedCount", {
              current: cards.length,
              max: LOOKING_FOR_MOST_WANTED_MAX,
            })}
          </span>
        </h2>
        <p className="text-xs text-foreground/70">
          {t("lookingFor.manage.mostWantedDescription", { max: LOOKING_FOR_MOST_WANTED_MAX })}
        </p>
      </div>
      {cards.length === 0 ? (
        <EmptyState
          size="compact"
          icon={IconStar}
          className="rounded-card border bg-card"
          title={t("lookingFor.manage.mostWantedEmpty")}
          description={canEdit ? t("lookingFor.manage.mostWantedEmptyHint") : undefined}
        />
      ) : (
        <ol className={LOOKING_FOR_MOST_WANTED_GRID_CLASS}>
          {cards.map((card, index) => (
            <LookingForMostWantedTile key={lookingForCardKey(card)} card={card}>
              {canEdit && (
                <div className="flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("lookingFor.manage.moveEarlier", { name: card.name })}
                    disabled={index === 0}
                    onClick={() => onChange(moveListItem(cards, index, index - 1))}
                  >
                    <IconArrowLeft />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("lookingFor.manage.unmarkMostWanted", { name: card.name })}
                    title={t("lookingFor.manage.unmarkMostWanted", { name: card.name })}
                    onClick={() => onChange(withoutLookingForCards(cards, [card]))}
                  >
                    <IconStarOff />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("lookingFor.manage.moveLater", { name: card.name })}
                    disabled={index === cards.length - 1}
                    onClick={() => onChange(moveListItem(cards, index, index + 1))}
                  >
                    <IconArrowRight />
                  </Button>
                </div>
              )}
            </LookingForMostWantedTile>
          ))}
          {canEdit && cards.length < LOOKING_FOR_MOST_WANTED_MAX && (
            <li className="flex min-w-0">
              <button
                type="button"
                onClick={onAddCards}
                className="flex min-h-40 w-full flex-col items-center justify-center gap-1.5 rounded-card border border-dashed border-input p-2 text-center text-xs font-medium text-foreground/70 transition-colors outline-none hover:bg-foreground/6 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
              >
                <IconPlus className="size-5" aria-hidden />
                {t("lookingFor.manage.addMostWanted")}
              </button>
            </li>
          )}
        </ol>
      )}
    </section>
  );
}
