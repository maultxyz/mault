import { InfoTooltip } from "@/components/info-tooltip";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { formatCameraExposure } from "@/features/calibration/lib/foil-lighting-calibration";
import type { FoilLightingExposurePickerProps } from "@/lib/interfaces/calibration";
import { useTranslation } from "react-i18next";

export function FoilLightingExposurePicker({
  cameraExposures,
  chosenCameraExposures,
  disabled,
  onChange,
}: FoilLightingExposurePickerProps) {
  const { t } = useTranslation("calibration");

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
        {t("foilLightingCalibration.exposuresHeading")}
        <InfoTooltip description={t("foilLightingCalibration.exposuresHelp")} />
      </legend>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {cameraExposures.map((cameraExposure) => (
          <Label key={cameraExposure} className="tabular-nums">
            <Checkbox
              checked={chosenCameraExposures.includes(cameraExposure)}
              disabled={disabled}
              onCheckedChange={(checked) =>
                onChange(
                  cameraExposures.filter((exposure) =>
                    exposure === cameraExposure
                      ? checked
                      : chosenCameraExposures.includes(exposure),
                  ),
                )
              }
            />
            {formatCameraExposure(cameraExposure)}
          </Label>
        ))}
      </div>
      {chosenCameraExposures.length === 0 && (
        <p role="status" className="text-xs text-warning-foreground">
          {t("foilLightingCalibration.noExposureChosen")}
        </p>
      )}
    </fieldset>
  );
}
