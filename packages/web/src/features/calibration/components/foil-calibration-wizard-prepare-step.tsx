import type { FoilCalibrationWizardPrepareStepProps } from "@/lib/interfaces/calibration";
import { cn } from "@/lib/utils";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
} from "@magic-vault/shared";
import { FOIL_CALIBRATION_WIZARD_SUGGESTED_CARDS_PER_FINISH } from "@/lib/constants/calibration";
import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function FoilCalibrationWizardPrepareStep({ readiness }: FoilCalibrationWizardPrepareStepProps) {
  const { t } = useTranslation("calibration");

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-foreground/70">
        {t("foilLightingCalibration.wizard.prepare.intro")}
      </p>
      <ul className="flex flex-col gap-2">
        {readiness.map((check) => (
          <li key={check.key} className="flex items-start gap-2">
            {check.isMet ? (
              <IconCircleCheck aria-hidden="true" className="mt-px size-4 shrink-0 text-success-foreground" />
            ) : (
              <IconAlertTriangle aria-hidden="true" className="mt-px size-4 shrink-0 text-warning-foreground" />
            )}
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className={cn("text-sm", !check.isMet && "font-medium")}>
                {t(`foilLightingCalibration.wizard.prepare.checks.${check.key}.label`)}
                <span className="sr-only">
                  {": "}
                  {check.isMet
                    ? t("foilLightingCalibration.wizard.prepare.met")
                    : t("foilLightingCalibration.wizard.prepare.notMet")}
                </span>
              </p>
              {!check.isMet && (
                <p className="text-xs text-foreground/70">
                  {t(`foilLightingCalibration.wizard.prepare.checks.${check.key}.fix`, {
                    version: FIRMWARE_FEATURE_MIN_VERSIONS.ledStrips,
                  })}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <section className="flex flex-col gap-1.5 border-t pt-3">
        <h4 className="text-xs font-medium">
          {t("foilLightingCalibration.wizard.prepare.tipsHeading")}
        </h4>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          <li>
            {t("foilLightingCalibration.wizard.prepare.tips.cards", {
              count: FOIL_CALIBRATION_WIZARD_SUGGESTED_CARDS_PER_FINISH,
              min: FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
            })}
          </li>
          <li>{t("foilLightingCalibration.wizard.prepare.tips.bin")}</li>
          <li>{t("foilLightingCalibration.wizard.prepare.tips.light")}</li>
        </ul>
      </section>
    </div>
  );
}
