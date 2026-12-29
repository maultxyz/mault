import { InfoTooltip } from "@/components/info-tooltip";
import { ScanPhoto } from "@/components/scan-photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isReadAsOtherFinish } from "@/features/calibration/lib/foil-lighting-calibration";
import { gamesQueryOptions } from "@/features/games/api/games";
import { FOIL_LIGHTING_CALIBRATION_LOG_COLLAPSED_COUNT } from "@/lib/constants/calibration";
import type { FoilLightingCalibrationLogProps } from "@/lib/interfaces/calibration";
import { cn } from "@/lib/utils";
import {
  IconArrowBackUp,
  IconChevronDown,
  IconChevronUp,
  IconTrash,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function FoilLightingCalibrationLog({
  showsGames,
  showsColorShiftMaps,
  cards,
  recommendedSettings,
  onRemovedChange,
}: FoilLightingCalibrationLogProps) {
  const { t } = useTranslation("calibration");
  const headingId = useId();
  const listId = useId();
  const [isShowingAllCards, setIsShowingAllCards] = useState(false);
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const cardLabelOf = (cardNumber: number, gameKey?: string | null) =>
    gameKey && showsGames
      ? `${cardNumber} (${games.find(({ key }) => key === gameKey)?.name ?? gameKey})`
      : String(cardNumber);
  const misreadCardGuids = useMemo(
    () =>
      new Set(
        recommendedSettings
          ? cards
              .filter((card) => isReadAsOtherFinish(card, recommendedSettings))
              .map(({ guid }) => guid)
          : [],
      ),
    [cards, recommendedSettings],
  );
  const removedCount = cards.filter((card) => card.isRemoved).length;
  const newestCardsFirst = cards.toReversed();
  const isCollapsible =
    newestCardsFirst.length > FOIL_LIGHTING_CALIBRATION_LOG_COLLAPSED_COUNT;
  const shownCards =
    isCollapsible && !isShowingAllCards
      ? newestCardsFirst.slice(0, FOIL_LIGHTING_CALIBRATION_LOG_COLLAPSED_COUNT)
      : newestCardsFirst;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h3 id={headingId} className="text-xs font-medium">
            {t("foilLightingCalibration.log.heading")}
          </h3>
          <InfoTooltip
            description={[
              t("foilLightingCalibration.log.help"),
              ...(showsColorShiftMaps
                ? [t("foilLightingCalibration.colorShiftMap.help")]
                : []),
              t("foilLightingCalibration.keptNotice"),
            ].join(" ")}
          />
        </div>
        <span role="status" className="text-xs text-foreground/70 tabular-nums">
          {removedCount > 0 &&
            t("foilLightingCalibration.log.removedCount", {
              count: removedCount,
            })}
        </span>
      </div>
      <ul
        id={listId}
        className="grid border-t sm:grid-cols-2 sm:gap-x-6 2xl:grid-cols-3"
      >
        {shownCards.map(({ guid, gameKey, cardNumber, isRemoved, isFoil, thumbnailUrl, colorShiftMapUrl }) => (
          <li
            key={guid}
            className="flex items-center gap-2 border-b py-1.5"
          >
            <div
              className={cn(
                "flex shrink-0 gap-1",
                isRemoved && "opacity-40",
              )}
            >
              <ScanPhoto
                src={thumbnailUrl}
                alt={t("foilLightingCalibration.log.photo", {
                  number: cardLabelOf(cardNumber, gameKey),
                })}
                className={showsColorShiftMaps ? "w-20" : "w-12"}
              />
              {showsColorShiftMaps && colorShiftMapUrl && (
                <ScanPhoto
                  src={colorShiftMapUrl}
                  alt={t("foilLightingCalibration.colorShiftMap.map", {
                    number: cardLabelOf(cardNumber, gameKey),
                  })}
                  className="w-20"
                />
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span
                className={cn(
                  "text-sm tabular-nums",
                  isRemoved && "text-foreground/70 line-through",
                )}
              >
                {t("foilLightingCalibration.log.card", {
                  number: cardLabelOf(cardNumber, gameKey),
                })}
              </span>
              <div className="flex flex-wrap gap-1">
                <Badge variant="secondary">
                  {t(
                    `foilLightingCalibration.log.stack.${isFoil ? "foil" : "nonFoil"}`,
                  )}
                </Badge>
                {isRemoved && (
                  <Badge variant="outline">
                    {t("foilLightingCalibration.log.removed")}
                  </Badge>
                )}
                {misreadCardGuids.has(guid) && (
                  <Badge variant="warning">
                    {t(
                      `foilLightingCalibration.log.readAs.${isFoil ? "nonFoil" : "foil"}`,
                    )}
                  </Badge>
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              aria-label={t(
                `foilLightingCalibration.log.${isRemoved ? "putBackCard" : "removeCard"}`,
                { number: cardLabelOf(cardNumber, gameKey) },
              )}
              onClick={() =>
                onRemovedChange({ cardGuid: guid, isRemoved: !isRemoved })
              }
            >
              {isRemoved ? <IconArrowBackUp /> : <IconTrash />}
              {t(
                `foilLightingCalibration.log.${isRemoved ? "putBack" : "remove"}`,
              )}
            </Button>
          </li>
        ))}
      </ul>
      {isCollapsible && (
        <Button
          type="button"
          variant="ghost"
          className="self-start"
          aria-expanded={isShowingAllCards}
          aria-controls={listId}
          onClick={() => setIsShowingAllCards((isShowing) => !isShowing)}
        >
          {isShowingAllCards ? <IconChevronUp /> : <IconChevronDown />}
          {isShowingAllCards
            ? t("foilLightingCalibration.log.showFewer")
            : t("foilLightingCalibration.log.showAll", { count: cards.length })}
        </Button>
      )}
    </section>
  );
}
