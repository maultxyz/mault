import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  FEED_RETRY_COUNT_MAX,
  FEED_RETRY_COUNT_MIN,
  FIRMWARE_CONFIG_DELAY_MAX_MS,
  FIRMWARE_FEATURE_MIN_VERSIONS,
  FIRMWARE_FEED_DURATION_MAX_MS,
  isFirmwareFeatureSupported,
  pulseToDirectionalSpeed,
  pulseToSignedPercent,
  SERVO_PULSE_CENTER,
  SERVO_PULSE_MAX,
  SERVO_PULSE_MIN,
  signedPercentToPulse,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SliderField } from "@/components/ui/slider-field";
import { StepperRow } from "@/components/ui/stepper-row";
import { Surface } from "@/components/ui/surface";
import {
  FEEDER_DURATION_SLIDER_MAX,
  FEEDER_PAUSE_DURATION_SLIDER_MAX,
  FEEDER_PULSE_DURATION_SLIDER_MAX,
  FEEDER_REVERSE_DURATION_SLIDER_MAX,
  FEEDER_SETTLE_DURATION_SLIDER_MAX,
  FEEDER_STOP_PULSE_SLIDER_RANGE,
  sliderMax,
} from "@/lib/constants/calibration";
import { SPACING } from "@/lib/constants/theme";
import type { FeederPanelProps } from "@/lib/interfaces/calibration";
import { SectionHeader } from "@/components/ui/section-header";

export function FeederPanel({ state, firmwareVersion }: FeederPanelProps) {
  const { t } = useTranslation();
  const [advanced, setAdvanced] = useState(false);
  const values = state.feederValues;
  const stopPulse = state.feederStopPulse;
  const center = stopPulse ?? SERVO_PULSE_CENTER;
  const disabled = !state.canCalibrate;
  const ms = (value: number) => t("calibration.msValue", { value });
  const speedLabel = (pulse: number) => {
    const speed = pulseToDirectionalSpeed(pulse, center);
    return `${t(`calibration.feeder.${speed.direction}`)} ${speed.magnitude}%`;
  };
  const rollbackSupported = isFirmwareFeatureSupported(firmwareVersion, "feederRollback");

  const timing = (
    field: "duration" | "pulseDuration" | "pauseDuration" | "settleDuration" | "reverseDuration",
    labelKey: string,
    min: number,
    max: number,
    valueLabel: string,
    description?: string,
  ) => (
    <SliderField
      label={t(labelKey)}
      description={description}
      valueLabel={valueLabel}
      numberInput={{
        unit: t("units.milliseconds"),
        max: field === "duration" ? FIRMWARE_FEED_DURATION_MAX_MS : FIRMWARE_CONFIG_DELAY_MAX_MS,
        note: valueLabel === ms(values[field]) ? undefined : valueLabel,
      }}
      accessibilityLabel={t(labelKey)}
      min={min}
      max={sliderMax(values[field], max)}
      step={10}
      disabled={disabled}
      value={values[field]}
      onValueChange={(value) => state.handleFeederChange(field, value)}
    >
      {advanced ? (
        <StepperRow
          value={values[field]}
          min={min}
          bigStep={10}
          smallStep={1}
          disabled={disabled}
          valueLabel={valueLabel}
          onChange={(value) => state.handleFeederChange(field, value)}
        />
      ) : null}
    </SliderField>
  );

  const speed = (field: "speed" | "reverseSpeed", labelKey: string, description?: string) => (
    <SliderField
      label={t(labelKey)}
      description={description}
      valueLabel={speedLabel(values[field])}
      numberInput={{
        unit: t("units.percent"),
        note: t(`calibration.feeder.${pulseToDirectionalSpeed(values[field], center).direction}`),
      }}
      accessibilityLabel={t(labelKey)}
      min={-100}
      max={100}
      disabled={disabled}
      value={pulseToSignedPercent(values[field], center)}
      onValueChange={(value) => state.handleFeederChange(field, signedPercentToPulse(value, center))}
    >
      {advanced ? (
        <StepperRow
          value={values[field]}
          min={SERVO_PULSE_MIN}
          max={SERVO_PULSE_MAX}
          bigStep={10}
          smallStep={1}
          disabled={disabled}
          valueLabel={String(values[field])}
          onChange={(value) => state.handleFeederChange(field, value)}
        />
      ) : null}
    </SliderField>
  );

  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader
        title={t("calibration.feeder.heading")}
        action={
          <Button
            size="sm"
            variant="ghost"
            label={advanced ? t("calibration.feeder.hideAdvanced") : t("calibration.feeder.showAdvanced")}
            onPress={() => setAdvanced((value) => !value)}
          />
        }
      />
      <Surface style={{ gap: SPACING.xl }}>
        {speed("speed", "calibration.feeder.speedLabel", t("calibration.feeder.speedTooltip"))}
        <SliderField
          label={t("calibration.feeder.stopPulseLabel")}
          description={t("calibration.feeder.stopPulseDescription")}
          valueLabel={
            stopPulse === null ? t("calibration.feeder.stopPulseDefault", { pulse: SERVO_PULSE_CENTER }) : String(stopPulse)
          }
          numberInput={{
            unit: t("units.microseconds"),
            min: SERVO_PULSE_MIN,
            max: SERVO_PULSE_MAX,
            note: stopPulse === null ? t("calibration.feeder.stopPulseDefaultNote") : undefined,
          }}
          accessibilityLabel={t("calibration.feeder.stopPulseLabel")}
          min={SERVO_PULSE_CENTER - FEEDER_STOP_PULSE_SLIDER_RANGE}
          max={SERVO_PULSE_CENTER + FEEDER_STOP_PULSE_SLIDER_RANGE}
          disabled={disabled}
          value={center}
          onValueChange={state.handleFeederStopPulseChange}
        >
          <StepperRow
            value={center}
            min={SERVO_PULSE_MIN}
            max={SERVO_PULSE_MAX}
            bigStep={10}
            smallStep={1}
            disabled={disabled}
            valueLabel={String(center)}
            onChange={state.handleFeederStopPulseChange}
          />
          {stopPulse !== null ? (
            <Button
              size="sm"
              variant="secondary"
              label={t("calibration.feeder.resetStopPulse")}
              disabled={disabled}
              onPress={state.handleResetFeederStopPulse}
            />
          ) : null}
        </SliderField>
        {timing("duration", "calibration.feeder.timeoutLabel", 10, FEEDER_DURATION_SLIDER_MAX, ms(values.duration))}
        <SliderField
          label={t("calibration.feeder.feedRetryCountLabel")}
          description={t("calibration.feeder.feedRetryCountDescription")}
          valueLabel={values.feedRetryCount === 0 ? t("calibration.feeder.off") : String(values.feedRetryCount)}
          numberInput={{ note: values.feedRetryCount === 0 ? t("calibration.feeder.off") : undefined }}
          accessibilityLabel={t("calibration.feeder.feedRetryCountLabel")}
          min={FEED_RETRY_COUNT_MIN}
          max={FEED_RETRY_COUNT_MAX}
          step={1}
          value={values.feedRetryCount}
          onValueChange={(value) => state.handleFeederChange("feedRetryCount", value)}
        />
        <View style={{ gap: SPACING.sm }}>
          {timing(
            "pulseDuration",
            "calibration.feeder.pulseDurationLabel",
            0,
            FEEDER_PULSE_DURATION_SLIDER_MAX,
            values.pulseDuration <= 0 ? t("calibration.continuous") : ms(values.pulseDuration),
          )}
          <Button
            size="sm"
            variant="secondary"
            label={t("calibration.feeder.continuousFeedButton")}
            disabled={disabled || values.pulseDuration <= 0}
            onPress={() => state.handleFeederChange("pulseDuration", 0)}
          />
        </View>
        {timing("pauseDuration", "calibration.feeder.pauseDurationLabel", 0, FEEDER_PAUSE_DURATION_SLIDER_MAX, ms(values.pauseDuration))}
        {timing(
          "settleDuration",
          "calibration.feeder.settleDurationLabel",
          0,
          FEEDER_SETTLE_DURATION_SLIDER_MAX,
          ms(values.settleDuration),
          t("calibration.feeder.settleDurationDescription"),
        )}
        {rollbackSupported ? (
          <>
            {timing(
              "reverseDuration",
              "calibration.feeder.reverseDurationLabel",
              0,
              FEEDER_REVERSE_DURATION_SLIDER_MAX,
              values.reverseDuration <= 0 ? t("calibration.feeder.off") : ms(values.reverseDuration),
              t("calibration.feeder.reverseDurationDescription"),
            )}
            {values.reverseDuration > 0 ? speed("reverseSpeed", "calibration.feeder.reverseSpeedLabel") : null}
          </>
        ) : (
          <AppText size="xs" tone="secondary">
            {`${t("calibration.feeder.reverseDurationLabel")}: ${t("calibration.firmwareRequired", {
              version: FIRMWARE_FEATURE_MIN_VERSIONS.feederRollback,
            })}`}
          </AppText>
        )}
      </Surface>
    </View>
  );
}
