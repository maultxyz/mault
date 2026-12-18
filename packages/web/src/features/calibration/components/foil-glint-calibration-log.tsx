import { ScanPhoto } from "@/components/scan-photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isReadAsOtherFinish } from "@/features/calibration/lib/foil-glint-calibration";
import type { FoilGlintCalibrationLogProps } from "@/lib/interfaces/calibration";
import { cn } from "@/lib/utils";
import { IconArrowBackUp, IconTrash } from "@tabler/icons-react";
import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";

export function FoilGlintCalibrationLog({
  cards,
  recommendedSettings,
  onRemovedChange,
}: FoilGlintCalibrationLogProps) {
  const { t } = useTranslation("calibration");
  const headingId = useId();
  const misreadCardNumbers = useMemo(
    () =>
      new Set(
        recommendedSettings
          ? cards
              .filter((card) => isReadAsOtherFinish(card, recommendedSettings))
              .map(({ cardNumber }) => cardNumber)
          : [],
      ),
    [cards, recommendedSettings],
  );
  const removedCount = cards.filter((card) => card.isRemoved).length;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id={headingId} className="text-xs font-medium">
          {t("foilLightingCalibration.log.heading")}
        </h3>
        <span role="status" className="text-xs text-foreground/70 tabular-nums">
          {removedCount > 0 &&
            t("foilLightingCalibration.log.removedCount", {
              count: removedCount,
            })}
        </span>
      </div>
      <p className="text-xs text-foreground/70">
        {t("foilLightingCalibration.log.help")}
      </p>
      <ul className="flex max-h-72 flex-col gap-1.5 overflow-y-auto rounded-lg bg-foreground/6 p-1.5">
        {cards.toReversed().map(({ guid, cardNumber, isRemoved, isFoil, thumbnailUrl }) => (
          <li
            key={guid}
            className="flex items-center gap-2 rounded-lg bg-card p-1.5 [contain-intrinsic-size:auto_5rem] [content-visibility:auto]"
          >
            <div className={cn("w-12 shrink-0", isRemoved && "opacity-40")}>
              <ScanPhoto
                src={thumbnailUrl}
                alt={t("foilLightingCalibration.log.photo", {
                  number: cardNumber,
                })}
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span
                className={cn(
                  "text-sm tabular-nums",
                  isRemoved && "text-foreground/70 line-through",
                )}
              >
                {t("foilLightingCalibration.log.card", { number: cardNumber })}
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
                {misreadCardNumbers.has(cardNumber) && (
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
                { number: cardNumber },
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
    </section>
  );
}
