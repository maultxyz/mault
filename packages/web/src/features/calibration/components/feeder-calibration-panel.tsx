import { FirmwareFeatureGate } from "@/components/firmware-feature-gate";
import { SliderField } from "@/components/slider-field";
import { Button } from "@/components/ui/button";
import { RawStepperRow } from "@/features/calibration/components/raw-stepper-row";
import {
  FEEDER_DURATION_SLIDER_MAX,
  FEEDER_PAUSE_DURATION_SLIDER_MAX,
  FEEDER_PULSE_DURATION_SLIDER_MAX,
  FEEDER_REVERSE_DURATION_SLIDER_MAX,
  FEEDER_SETTLE_DURATION_SLIDER_MAX,
  FEEDER_STOP_PULSE_SLIDER_RANGE,
  sliderMax,
} from "@/lib/constants/calibration";
import type { FeederCalibrationPanelProps } from "@/lib/interfaces/calibration";
import { cn } from "@/lib/utils";
import { IconChevronDown, IconRestore } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  pulseToDirectionalSpeed,
  FIRMWARE_CONFIG_DELAY_MAX_MS,
  FIRMWARE_FEED_DURATION_MAX_MS,
  pulseToSignedPercent,
  SERVO_PULSE_CENTER,
  SERVO_PULSE_MAX,
  SERVO_PULSE_MIN,
  signedPercentToPulse,
  FEED_RETRY_COUNT_MAX,
  FEED_RETRY_COUNT_MIN,
} from "@magic-vault/shared";

export function FeederCalibrationPanel({
  speedValue,
  durationValue,
  pulseDurationValue,
  pauseDurationValue,
  settleDurationValue,
  reverseSpeedValue,
  reverseDurationValue,
  feedRetryCountValue,
  stopPulse,
  canEditTimings,
  canCalibrate,
  onSpeedChange,
  onStopPulseChange,
  onResetStopPulse,
  onReverseSpeedChange,
  onFieldChange,
  fullWidth = false,
}: FeederCalibrationPanelProps) {
  const { t } = useTranslation("calibration");
  const { t: tCommon } = useTranslation("common");
  const msUnit = tCommon("units.milliseconds");
  const delayInput = { unit: msUnit, max: FIRMWARE_CONFIG_DELAY_MAX_MS };
  const [showAdvanced, setShowAdvanced] = useState(false);
  const center = stopPulse ?? SERVO_PULSE_CENTER;
  const speed = pulseToDirectionalSpeed(speedValue, center);
  const reverseSpeed = pulseToDirectionalSpeed(reverseSpeedValue, center);
  const ms = (value: number) => t("msValue", { value });
  const speedLabel = (s: typeof speed) =>
    `${t(`feederCalibrationPanel.${s.direction}`)} ${s.magnitude}%`;
  const pulseLabel =
    pulseDurationValue <= 0 ? t("continuous") : ms(pulseDurationValue);
  const reverseLabel =
    reverseDurationValue <= 0
      ? t("feederCalibrationPanel.off")
      : ms(reverseDurationValue);

  return (
    <div
      className={cn("grid grid-cols-1", !fullWidth && "md:grid-cols-3")}
      data-tour="feeder-calibration-panel"
    >
      <div
        className={cn(
          "flex flex-col gap-5 md:gap-2",
          !fullWidth && "col-span-2 lg:col-span-1",
        )}
      >
        <div className="flex items-center justify-end">
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex items-center gap-1 text-xs text-foreground/70 hover:text-foreground transition-colors"
          >
            <IconChevronDown
              className={showAdvanced ? "size-3 rotate-180" : "size-3"}
            />
            {showAdvanced
              ? t("feederCalibrationPanel.hideAdvanced")
              : t("feederCalibrationPanel.showAdvanced")}
          </button>
        </div>

        <SliderField
          label={t("feederCalibrationPanel.speedLabel")}
          description={t("feederCalibrationPanel.speedTooltip")}
          valueLabel={speedLabel(speed)}
          numberInput={{
            unit: tCommon("units.percent"),
            note: t(`feederCalibrationPanel.${speed.direction}`),
          }}
          min={-100}
          max={100}
          disabled={!canCalibrate}
          value={pulseToSignedPercent(speedValue, center)}
          onValueChange={(value) =>
            onSpeedChange(signedPercentToPulse(value, center))
          }
        >
          {showAdvanced && (
            <RawStepperRow
              value={speedValue}
              min={SERVO_PULSE_MIN}
              max={SERVO_PULSE_MAX}
              bigStep={10}
              smallStep={1}
              disabled={!canCalibrate}
              onChange={onSpeedChange}
              valueLabel={speedValue}
            />
          )}
        </SliderField>

        <SliderField
          label={t("feederCalibrationPanel.stopPulseLabel")}
          description={t("feederCalibrationPanel.stopPulseDescription")}
          valueLabel={
            stopPulse === null
              ? t("feederCalibrationPanel.stopPulseDefault", {
                  pulse: SERVO_PULSE_CENTER,
                })
              : stopPulse
          }
          numberInput={{
            unit: tCommon("units.microseconds"),
            min: SERVO_PULSE_MIN,
            max: SERVO_PULSE_MAX,
            note:
              stopPulse === null
                ? t("feederCalibrationPanel.stopPulseDefaultNote")
                : undefined,
          }}
          min={SERVO_PULSE_CENTER - FEEDER_STOP_PULSE_SLIDER_RANGE}
          max={SERVO_PULSE_CENTER + FEEDER_STOP_PULSE_SLIDER_RANGE}
          disabled={!canCalibrate}
          value={center}
          onValueChange={onStopPulseChange}
        >
          <RawStepperRow
            value={center}
            min={SERVO_PULSE_MIN}
            max={SERVO_PULSE_MAX}
            bigStep={10}
            smallStep={1}
            disabled={!canCalibrate}
            onChange={onStopPulseChange}
            valueLabel={center}
          />
          {stopPulse !== null && (
            <Button
              variant="outline"
              disabled={!canCalibrate}
              onClick={onResetStopPulse}
              className="w-full"
            >
              <IconRestore />
              {t("feederCalibrationPanel.resetStopPulse")}
            </Button>
          )}
        </SliderField>

        <SliderField
          label={t("feederCalibrationPanel.timeoutLabel")}
          valueLabel={ms(durationValue)}
          numberInput={{ unit: msUnit, max: FIRMWARE_FEED_DURATION_MAX_MS }}
          min={10}
          max={sliderMax(durationValue, FEEDER_DURATION_SLIDER_MAX)}
          step={10}
          disabled={!canEditTimings}
          value={durationValue}
          onValueChange={(value) => onFieldChange("duration", value)}
        >
          {showAdvanced && (
            <RawStepperRow
              value={durationValue}
              min={10}
              bigStep={100}
              smallStep={10}
              disabled={!canEditTimings}
              onChange={(value) => onFieldChange("duration", value)}
              valueLabel={ms(durationValue)}
            />
          )}
        </SliderField>

        <SliderField
          label={t("feederCalibrationPanel.feedRetryCountLabel")}
          description={t("feederCalibrationPanel.feedRetryCountDescription")}
          valueLabel={
            feedRetryCountValue === 0
              ? t("feederCalibrationPanel.off")
              : String(feedRetryCountValue)
          }
          numberInput={{
            note:
              feedRetryCountValue === 0
                ? t("feederCalibrationPanel.off")
                : undefined,
          }}
          min={FEED_RETRY_COUNT_MIN}
          max={FEED_RETRY_COUNT_MAX}
          step={1}
          value={feedRetryCountValue}
          onValueChange={(value) => onFieldChange("feedRetryCount", value)}
        />

        <SliderField
          label={t("feederCalibrationPanel.pulseDurationLabel")}
          valueLabel={pulseLabel}
          numberInput={{
            ...delayInput,
            note: pulseDurationValue <= 0 ? t("continuous") : undefined,
          }}
          min={0}
          max={sliderMax(pulseDurationValue, FEEDER_PULSE_DURATION_SLIDER_MAX)}
          disabled={!canEditTimings}
          value={pulseDurationValue}
          onValueChange={(value) => onFieldChange("pulseDuration", value)}
        >
          {showAdvanced && (
            <RawStepperRow
              value={pulseDurationValue}
              min={0}
              bigStep={10}
              smallStep={1}
              disabled={!canEditTimings}
              onChange={(value) => onFieldChange("pulseDuration", value)}
              valueLabel={pulseLabel}
            />
          )}
          <Button
            variant="outline"
            disabled={!canEditTimings}
            onClick={() => onFieldChange("pulseDuration", 0)}
            className="w-full"
          >
            {t("feederCalibrationPanel.continuousFeedButton")}
          </Button>
        </SliderField>

        <SliderField
          label={t("feederCalibrationPanel.pauseDurationLabel")}
          valueLabel={ms(pauseDurationValue)}
          numberInput={delayInput}
          min={0}
          max={sliderMax(pauseDurationValue, FEEDER_PAUSE_DURATION_SLIDER_MAX)}
          disabled={!canEditTimings}
          value={pauseDurationValue}
          onValueChange={(value) => onFieldChange("pauseDuration", value)}
        >
          {showAdvanced && (
            <RawStepperRow
              value={pauseDurationValue}
              min={0}
              bigStep={10}
              smallStep={1}
              disabled={!canEditTimings}
              onChange={(value) => onFieldChange("pauseDuration", value)}
              valueLabel={ms(pauseDurationValue)}
            />
          )}
        </SliderField>

        <SliderField
          label={t("feederCalibrationPanel.settleDurationLabel")}
          description={t("feederCalibrationPanel.settleDurationDescription")}
          valueLabel={ms(settleDurationValue)}
          numberInput={delayInput}
          min={0}
          max={sliderMax(
            settleDurationValue,
            FEEDER_SETTLE_DURATION_SLIDER_MAX,
          )}
          disabled={!canEditTimings}
          value={settleDurationValue}
          onValueChange={(value) => onFieldChange("settleDuration", value)}
        >
          {showAdvanced && (
            <RawStepperRow
              value={settleDurationValue}
              min={0}
              bigStep={10}
              smallStep={1}
              disabled={!canEditTimings}
              onChange={(value) => onFieldChange("settleDuration", value)}
              valueLabel={ms(settleDurationValue)}
            />
          )}
        </SliderField>

        <FirmwareFeatureGate
          feature="feederRollback"
          className="flex flex-col gap-5 md:gap-2"
        >
          <SliderField
            label={t("feederCalibrationPanel.reverseDurationLabel")}
            description={t("feederCalibrationPanel.reverseDurationDescription")}
            valueLabel={reverseLabel}
            numberInput={{
              ...delayInput,
              note:
                reverseDurationValue <= 0
                  ? t("feederCalibrationPanel.off")
                  : undefined,
            }}
            min={0}
            max={sliderMax(
              reverseDurationValue,
              FEEDER_REVERSE_DURATION_SLIDER_MAX,
            )}
            disabled={!canEditTimings}
            value={reverseDurationValue}
            onValueChange={(value) => onFieldChange("reverseDuration", value)}
          >
            {showAdvanced && (
              <RawStepperRow
                value={reverseDurationValue}
                min={0}
                bigStep={10}
                smallStep={1}
                disabled={!canEditTimings}
                onChange={(value) => onFieldChange("reverseDuration", value)}
                valueLabel={reverseLabel}
              />
            )}
          </SliderField>
          {reverseDurationValue > 0 && (
            <SliderField
              label={t("feederCalibrationPanel.reverseSpeedLabel")}
              valueLabel={speedLabel(reverseSpeed)}
              numberInput={{
                unit: tCommon("units.percent"),
                note: t(`feederCalibrationPanel.${reverseSpeed.direction}`),
              }}
              min={-100}
              max={100}
              disabled={!canCalibrate}
              value={pulseToSignedPercent(reverseSpeedValue, center)}
              onValueChange={(value) =>
                onReverseSpeedChange(signedPercentToPulse(value, center))
              }
            >
              {showAdvanced && (
                <RawStepperRow
                  value={reverseSpeedValue}
                  min={SERVO_PULSE_MIN}
                  max={SERVO_PULSE_MAX}
                  bigStep={10}
                  smallStep={1}
                  disabled={!canCalibrate}
                  onChange={onReverseSpeedChange}
                  valueLabel={reverseSpeedValue}
                />
              )}
            </SliderField>
          )}
        </FirmwareFeatureGate>
      </div>
    </div>
  );
}
