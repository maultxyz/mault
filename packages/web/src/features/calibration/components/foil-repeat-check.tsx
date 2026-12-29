import { Button } from "@/components/ui/button";
import { formatColorShift } from "@/features/calibration/lib/foil-lighting-calibration";
import type { FoilRepeatCheckProps } from "@/lib/interfaces/calibration";
import { foilReadingSpread } from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function FoilRepeatCheck({
  readingsByCard,
  settings,
  isMeasuring,
  canRun,
  onMeasure,
  onNextCard,
  onClear,
  onUseSpread,
}: FoilRepeatCheckProps) {
  const { t, i18n } = useTranslation("calibration");
  const headingId = useId();
  const spread = foilReadingSpread(readingsByCard);
  const measuredCards = readingsByCard.filter((readings) => readings.length > 0);
  const listFormat = new Intl.ListFormat(i18n.language, { style: "narrow" });

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="text-xs font-medium">
        {t("foilLightingCalibration.repeatCheck.heading")}
      </h3>
      <p className="text-xs text-foreground/70">
        {t("foilLightingCalibration.repeatCheck.help")}
      </p>
      {measuredCards.length > 0 && (
        <ul className="text-xs tabular-nums">
          {measuredCards.map((readings, index) => (
            <li key={index}>
              {t("foilLightingCalibration.repeatCheck.readings", {
                number: index + 1,
                readings: listFormat.format(readings.map(formatColorShift)),
              })}
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="text-xs text-foreground/70 tabular-nums">
        {isMeasuring
          ? t("foilLightingCalibration.repeatCheck.measuring")
          : spread
            ? t("foilLightingCalibration.repeatCheck.result", {
                variation: new Intl.NumberFormat(i18n.language, {
                  style: "percent",
                  maximumFractionDigits: 0,
                }).format(spread.typicalVariation),
              })
            : null}
      </p>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" variant="outline" disabled={!canRun} onClick={onMeasure}>
          {t("foilLightingCalibration.repeatCheck.measure")}
        </Button>
        {measuredCards.length > 0 && (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={isMeasuring || readingsByCard.at(-1)?.length === 0}
              onClick={onNextCard}
            >
              {t("foilLightingCalibration.repeatCheck.nextCard")}
            </Button>
            <Button type="button" variant="ghost" disabled={isMeasuring} onClick={onClear}>
              {t("foilLightingCalibration.repeatCheck.clear")}
            </Button>
          </>
        )}
        {spread && (
          <Button
            type="button"
            disabled={isMeasuring || settings.readingSpread === spread.readingSpread}
            onClick={() => onUseSpread(spread.readingSpread)}
          >
            {t("foilLightingCalibration.repeatCheck.use")}
          </Button>
        )}
      </div>
    </section>
  );
}
