import { Callout } from "@/components/callout";
import { SettingsSection } from "@/components/settings-section";
import { SliderField } from "@/components/slider-field";
import { useSerial } from "@/features/scanner/api/use-serial";
import type { SorterLedCalibrationSectionProps } from "@/lib/interfaces/calibration";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  SORTER_LED_BRIGHTNESS_MAX,
  SORTER_LED_BRIGHTNESS_MIN,
  sorterLedBrightnessPercent,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function SorterLedCalibrationSection({ draft }: SorterLedCalibrationSectionProps) {
  const { t } = useTranslation("calibration");
  const { t: tCommon } = useTranslation("common");
  const { isConnected } = useSerial();
  if (!draft.isEnabled) return null;
  return (
    <SettingsSection
      heading={t("sorterLeds.heading")}
      description={t("sorterLeds.description")}
    >
      <div className="flex flex-col gap-3">
        <SliderField
          label={t("sorterLeds.brightnessLabel")}
          description={draft.canPreview ? t("sorterLeds.previewHint") : t("sorterLeds.offlineHint")}
          valueLabel={t("sorterLeds.percent", {
            value: sorterLedBrightnessPercent(draft.ledBrightness),
          })}
          numberInput={{
            value: sorterLedBrightnessPercent(draft.ledBrightness),
            min: sorterLedBrightnessPercent(SORTER_LED_BRIGHTNESS_MIN),
            max: 100,
            unit: tCommon("units.percent"),
            onCommit: (percent) =>
              draft.setLedBrightness(
                Math.max(
                  SORTER_LED_BRIGHTNESS_MIN,
                  Math.round((percent / 100) * SORTER_LED_BRIGHTNESS_MAX),
                ),
              ),
          }}
          min={SORTER_LED_BRIGHTNESS_MIN}
          max={SORTER_LED_BRIGHTNESS_MAX}
          value={draft.ledBrightness}
          onValueChange={draft.setLedBrightness}
        />
        {draft.isPreviewFailing ? (
          <Callout variant="error">{t("sorterLeds.previewFailed")}</Callout>
        ) : isConnected && !draft.canPreview ? (
          <Callout>
            {t("sorterLeds.unsupported", {
              version: FIRMWARE_FEATURE_MIN_VERSIONS.ledStrips,
            })}
          </Callout>
        ) : null}
      </div>
    </SettingsSection>
  );
}
