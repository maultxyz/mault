import { InfoTooltip } from "@/components/info-tooltip";
import { ScanPhoto } from "@/components/scan-photo";
import { formatColorShift } from "@/features/calibration/lib/foil-lighting-calibration";
import type { FoilColorShiftMapPreviewProps } from "@/lib/interfaces/calibration";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function FoilColorShiftMapPreview({ preview }: FoilColorShiftMapPreviewProps) {
  const { t } = useTranslation("calibration");
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <h3 id={headingId} className="text-xs font-medium">
          {t("foilLightingCalibration.colorShiftMap.heading", {
            number: preview.cardNumber,
          })}
        </h3>
        <InfoTooltip description={t("foilLightingCalibration.colorShiftMap.help")} />
      </div>
      <div className="grid max-w-80 grid-cols-2 gap-1.5">
        <ScanPhoto
          src={preview.photoUrl}
          alt={t("foilLightingCalibration.log.photo", { number: preview.cardNumber })}
        />
        <ScanPhoto
          src={preview.mapUrl}
          alt={t("foilLightingCalibration.colorShiftMap.map", {
            number: preview.cardNumber,
          })}
        />
      </div>
      <p className="text-xs text-foreground/70 tabular-nums">
        {t("foilLightingCalibration.colorShiftMap.regions", {
          art: formatColorShift(preview.artColorShift),
          outsideArt: formatColorShift(preview.outsideArtColorShift),
        })}
      </p>
    </section>
  );
}
