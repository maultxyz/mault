import { SettingsSection } from "@/components/settings-section";
import { SliderField } from "@/components/slider-field";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CAPTURE_SETTLE_DELAY_SLIDER_MAX,
  MATCHES_NEEDED_MIN,
  MATCHES_NEEDED_SLIDER_MAX,
  sliderMax,
} from "@/lib/constants/calibration";
import { CAPTURE_TIMING_TYPED_MAX_MS, MATCHES_NEEDED_TYPED_MAX } from "@magic-vault/shared";
import type { CaptureTimingSectionProps } from "@/lib/interfaces/calibration";
import { useTranslation } from "react-i18next";

export function CaptureTimingSection({
  captureSettleDelayMs,
  captureStillCardTimeoutMs,
  matchesNeeded,
  showsStillCardTimeout,
  isLoading,
  onCaptureSettleChange,
  onCaptureStillCardTimeoutChange,
  onMatchesNeededChange,
}: CaptureTimingSectionProps) {
  const { t } = useTranslation("calibration");
  const { t: tCommon } = useTranslation("common");
  const msInput = isLoading
    ? undefined
    : { unit: tCommon("units.milliseconds"), max: CAPTURE_TIMING_TYPED_MAX_MS };
  const msValueLabel = (value: number) =>
    isLoading ? (
      <Skeleton className="h-5 w-12 rounded-sm" />
    ) : (
      t("msValue", { value })
    );

  return (
    <SettingsSection
      heading={t("cameraSections.timing.heading")}
      description={t("cameraSections.timing.description")}
    >
      <div className="grid gap-4 md:grid-cols-2 md:gap-x-6 md:gap-y-3 xl:grid-cols-3">
        <SliderField
          label={t("scanRegionCalibrationPanel.captureSettleLabel")}
          description={t("scanRegionCalibrationPanel.captureSettleDescription")}
          valueLabel={msValueLabel(captureSettleDelayMs)}
          numberInput={msInput}
          min={0}
          max={sliderMax(captureSettleDelayMs, CAPTURE_SETTLE_DELAY_SLIDER_MAX)}
          step={10}
          value={captureSettleDelayMs}
          onValueChange={onCaptureSettleChange}
        />
        {showsStillCardTimeout && (
          <SliderField
            label={t("scanRegionCalibrationPanel.stillCardTimeoutLabel")}
            description={t(
              "scanRegionCalibrationPanel.stillCardTimeoutDescription",
            )}
            valueLabel={msValueLabel(captureStillCardTimeoutMs)}
            numberInput={msInput}
            min={0}
            max={sliderMax(
              captureStillCardTimeoutMs,
              CAPTURE_SETTLE_DELAY_SLIDER_MAX,
            )}
            step={10}
            value={captureStillCardTimeoutMs}
            onValueChange={onCaptureStillCardTimeoutChange}
          />
        )}
        <SliderField
          label={t("scanRegionCalibrationPanel.matchesNeededLabel")}
          description={t("scanRegionCalibrationPanel.matchesNeededDescription")}
          valueLabel={
            isLoading ? <Skeleton className="h-5 w-6 rounded-sm" /> : matchesNeeded
          }
          numberInput={isLoading ? undefined : { max: MATCHES_NEEDED_TYPED_MAX }}
          min={MATCHES_NEEDED_MIN}
          max={sliderMax(matchesNeeded, MATCHES_NEEDED_SLIDER_MAX)}
          value={matchesNeeded}
          onValueChange={onMatchesNeededChange}
        />
      </div>
    </SettingsSection>
  );
}
