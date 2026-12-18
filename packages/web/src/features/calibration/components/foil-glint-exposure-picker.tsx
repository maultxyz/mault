import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { formatCameraExposure } from "@/features/calibration/lib/foil-glint-calibration";
import type { FoilGlintExposurePickerProps } from "@/lib/interfaces/calibration";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function FoilGlintExposurePicker({
  cameraExposures,
  chosenCameraExposures,
  disabled,
  onChange,
}: FoilGlintExposurePickerProps) {
  const { t } = useTranslation("calibration");
  const helpId = useId();

  return (
    <fieldset aria-describedby={helpId} className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-xs font-medium">
        {t("foilLightingCalibration.exposuresHeading")}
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
      <p id={helpId} className="text-xs text-foreground/70">
        {t("foilLightingCalibration.exposuresHelp")}
      </p>
      {chosenCameraExposures.length === 0 && (
        <p role="status" className="text-xs text-warning-foreground">
          {t("foilLightingCalibration.noExposureChosen")}
        </p>
      )}
    </fieldset>
  );
}
