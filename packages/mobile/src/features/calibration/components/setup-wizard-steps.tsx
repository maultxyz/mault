import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  isFirmwareFeatureSupported,
  pulseToPercent,
  pulseToSignedPercent,
  SERVO_PULSE_CENTER,
  SERVO_PULSE_MAX,
  SERVO_PULSE_MIN,
  FIRMWARE_CONFIG_DELAY_MAX_MS,
  percentToPulse,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Icon } from "@/components/ui/icon";
import { IconBadge } from "@/components/ui/icon-badge";
import { OptionSheet } from "@/components/ui/option-sheet";
import { Pill } from "@/components/ui/pill";
import { SelectField } from "@/components/ui/select-field";
import { SliderField } from "@/components/ui/slider-field";
import { StepperRow } from "@/components/ui/stepper-row";
import { Surface } from "@/components/ui/surface";
import { useSorter } from "@/features/sorter/api/use-sorter";
import {
  FEEDER_STOP_GUIDE_STEPS,
  FEEDER_STOP_PULSE_SLIDER_RANGE,
  MODULE_DELAY_FIELDS,
  MODULE_DELAY_FIRMWARE_FEATURES,
  MODULE_DELAY_SLIDER_MAX,
  PUSH_TEST_DIRECTIONS,
  PUSHER_SUGGESTED_OFFSET_PERCENT,
  SETUP_INTRO_PARTS,
  SETUP_SERVO_POSITIONS,
  sliderMax,
} from "@/lib/constants/calibration";
import { SPACING } from "@/lib/constants/theme";
import type {
  SetupIrSensor,
  SetupModuleStepProps,
  SetupServoStepProps,
  SetupStepHeadingProps,
  SetupWizardStepProps,
} from "@/lib/interfaces/calibration";
import { useTheme } from "@/hooks/use-theme";

function StepHeading({ title, body }: SetupStepHeadingProps) {
  return (
    <View style={{ gap: SPACING.xs }}>
      <AppText size="lg" heading weight="semibold" accessibilityRole="header">
        {title}
      </AppText>
      {body ? <AppText tone="secondary">{body}</AppText> : null}
    </View>
  );
}

export function SetupIntroStep() {
  const { t } = useTranslation();
  return (
    <>
      <StepHeading title={t("calibration.setupWizard.intro.heading")} body={t("calibration.setupWizard.intro.body")} />
      <View style={{ gap: SPACING.sm }}>
        <AppText size="xs" tone="secondary" weight="medium">
          {t("calibration.setupWizard.partsHeading")}
        </AppText>
        <Surface style={{ gap: SPACING.md }}>
          {SETUP_INTRO_PARTS.map(({ key, icon }) => (
            <View key={key} style={{ flexDirection: "row", gap: SPACING.md, alignItems: "flex-start" }}>
              <IconBadge name={icon} tone="primary" />
              <View style={{ flex: 1 }}>
                <AppText weight="medium">{t(`calibration.setupWizard.intro.parts.${key}.name`)}</AppText>
                <AppText tone="secondary">{t(`calibration.setupWizard.intro.parts.${key}.desc`)}</AppText>
              </View>
            </View>
          ))}
        </Surface>
      </View>
      <AppText size="xs" tone="secondary">
        {t("calibration.setupWizard.intro.skipNote")}
      </AppText>
    </>
  );
}

export function SetupModuleCountStep({ wizard }: SetupWizardStepProps) {
  const { t } = useTranslation();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const { layout, detection } = wizard;
  return (
    <>
      <StepHeading
        title={t("calibration.setupWizard.moduleCount.heading")}
        body={t("calibration.setupWizard.moduleCount.body")}
      />
      <Surface style={{ gap: SPACING.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <View style={{ flex: 1 }}>
            <SelectField
              value={t("calibration.moduleCount.value", { count: layout.moduleCount })}
              placeholder={t("calibration.moduleCount.label")}
              onPress={() => setIsPickerOpen(true)}
            />
          </View>
          {detection.isSupported ? (
            <Button
              variant="secondary"
              label={t("calibration.moduleCount.detect.button")}
              loading={detection.isDetecting}
              disabled={!detection.canDetect}
              onPress={() => void detection.detect()}
            />
          ) : null}
        </View>
        {detection.outcome?.kind === "found" ? (
          <Callout tone="success" title={t("calibration.moduleCount.detect.found", { count: detection.outcome.count })} />
        ) : null}
        {detection.outcome?.kind === "noneFound" ? (
          <Callout tone="warning" title={t("calibration.moduleCount.detect.noneFound")} />
        ) : null}
        {detection.outcome?.kind === "failed" ? (
          <Callout tone="destructive" title={t("calibration.moduleCount.detect.failed")} />
        ) : null}
      </Surface>
      <OptionSheet
        visible={isPickerOpen}
        title={t("calibration.moduleCount.label")}
        options={layout.moduleOptions.map((count) => ({
          value: String(count),
          label: t("calibration.moduleCount.value", { count }),
        }))}
        selected={[String(layout.moduleCount)]}
        onSelect={(value) => {
          setIsPickerOpen(false);
          layout.setModuleCount(Number(value));
        }}
        onClose={() => setIsPickerOpen(false)}
      />
    </>
  );
}

export function SetupServoStep({ wizard, module, position }: SetupServoStepProps) {
  const { t } = useTranslation();
  const value = wizard.calibrationFor(module)[position.calKey];
  const positions = SETUP_SERVO_POSITIONS.filter((p) => p.servo === position.servo);
  const currentIndex = positions.findIndex((p) => p.calKey === position.calKey);
  return (
    <>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs }}>
        {positions.map((p, i) => (
          <Pill
            key={p.calKey}
            tone={i === currentIndex ? "primary" : "neutral"}
            icon={i < currentIndex ? "check" : undefined}
            label={t(`calibration.positions.${p.position}`)}
          />
        ))}
      </View>
      <StepHeading title={t(`calibration.setupWizard.positions.${position.calKey}.title`)} />
      <Surface style={{ gap: SPACING.xs }}>
        <AppText size="xs" weight="medium" tone="secondary">
          {t("calibration.setupWizard.aboutPart", { servo: t(`calibration.servos.${position.servo}`) })}
        </AppText>
        <AppText size="xs" tone="secondary">
          {t(`calibration.setupWizard.servos.${position.servo}`)}
        </AppText>
      </Surface>
      <View style={{ gap: SPACING.xs }}>
        <AppText size="xs" weight="medium" tone="secondary">
          {t("calibration.setupWizard.howToSet")}
        </AppText>
        <AppText>{t(`calibration.setupWizard.positions.${position.calKey}.body`, PUSHER_SUGGESTED_OFFSET_PERCENT)}</AppText>
      </View>
      <Surface>
        <SliderField
          label={t("calibration.setupWizard.positionLabel")}
          valueLabel={t("calibration.setupWizard.percent", { value: pulseToPercent(value) })}
          numberInput={{
            value: pulseToPercent(value),
            min: 0,
            max: 100,
            unit: t("units.percent"),
            onCommit: (percent) => wizard.setServoValue(percentToPulse(percent)),
          }}
          accessibilityLabel={t("calibration.setupWizard.positionLabel")}
          min={SERVO_PULSE_MIN}
          max={SERVO_PULSE_MAX}
          step={1}
          value={value}
          onValueChange={wizard.setServoValue}
        >
          <StepperRow
            value={value}
            min={SERVO_PULSE_MIN}
            max={SERVO_PULSE_MAX}
            bigStep={10}
            smallStep={1}
            valueLabel={String(value)}
            onChange={wizard.setServoValue}
          />
        </SliderField>
      </Surface>
    </>
  );
}

export function SetupModuleDelaysStep({ wizard, module }: SetupModuleStepProps) {
  const { t } = useTranslation();
  const { firmwareVersion } = useSorter();
  const calibration = wizard.calibrationFor(module);
  return (
    <>
      <StepHeading
        title={t("calibration.setupWizard.moduleDelays.heading")}
        body={t("calibration.setupWizard.moduleDelays.body")}
      />
      <Surface style={{ gap: SPACING.xl }}>
        {MODULE_DELAY_FIELDS.map((field) => {
          const value = calibration[field];
          const feature = MODULE_DELAY_FIRMWARE_FEATURES[field];
          const supported = !feature || isFirmwareFeatureSupported(firmwareVersion, feature);
          return (
            <SliderField
              key={field}
              label={t(`calibration.delays.${field}.label`)}
              description={
                supported
                  ? t(`calibration.delays.${field}.description`)
                  : t("calibration.firmwareRequired", { version: feature ? FIRMWARE_FEATURE_MIN_VERSIONS[feature] : "" })
              }
              valueLabel={t("calibration.msValue", { value })}
              numberInput={{ unit: t("units.milliseconds"), max: FIRMWARE_CONFIG_DELAY_MAX_MS }}
              accessibilityLabel={t(`calibration.delays.${field}.label`)}
              min={0}
              max={sliderMax(value, MODULE_DELAY_SLIDER_MAX[field])}
              step={10}
              disabled={!supported}
              value={value}
              onValueChange={(next) => wizard.setDelay(module, field, next)}
            />
          );
        })}
        <View style={{ gap: SPACING.sm }}>
          <AppText size="xs" weight="medium">
            {t("calibration.pushTestLabel")}
          </AppText>
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            {PUSH_TEST_DIRECTIONS.map((direction) => (
              <Button
                key={direction}
                style={{ flex: 1 }}
                variant="secondary"
                icon="play"
                label={t(`calibration.positions.${direction}`).toUpperCase()}
                loading={wizard.pushTestingModule === module}
                disabled={wizard.pushTestingModule !== null}
                onPress={() => void wizard.pushTest(module, direction)}
              />
            ))}
          </View>
        </View>
      </Surface>
      <AppText size="xs" tone="secondary">
        {t("calibration.setupWizard.moduleDelays.testHint")}
      </AppText>
    </>
  );
}

function SetupIrSensorRow({ label, hint, present, seen }: SetupIrSensor) {
  const { t } = useTranslation();
  const colors = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${present ? t("calibration.setupWizard.irSensors.present") : t("calibration.setupWizard.irSensors.clear")}${seen ? `, ${t("calibration.setupWizard.irSensors.verified")}` : ""}`}
      style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}
    >
      <View style={{ flex: 1 }}>
        <AppText weight="medium">{label}</AppText>
        <AppText size="xs" tone="secondary">
          {hint}
        </AppText>
      </View>
      <Pill
        tone={present ? "primary" : "neutral"}
        label={present ? t("calibration.setupWizard.irSensors.present") : t("calibration.setupWizard.irSensors.clear")}
      />
      {seen ? <Icon name="success" color={colors.successForeground} /> : null}
    </View>
  );
}

export function SetupIrSensorsStep({ wizard }: SetupWizardStepProps) {
  const { t } = useTranslation();
  const sensors: SetupIrSensor[] = [
    ...Array.from({ length: wizard.layout.moduleCount }, (_, i) => ({
      key: `module-${i + 1}`,
      label: t("calibration.setupWizard.irSensors.moduleSensor", { module: i + 1 }),
      hint: t("calibration.setupWizard.irSensors.moduleHint"),
      present: wizard.irReading?.modules[i] ?? false,
      seen: wizard.irSeen.modules.has(i + 1),
    })),
    {
      key: "hopper",
      label: t("calibration.setupWizard.irSensors.hopperSensor"),
      hint: t("calibration.setupWizard.irSensors.hopperHint"),
      present: wizard.irReading?.hopper ?? false,
      seen: wizard.irSeen.hopper,
    },
  ];
  return (
    <>
      <StepHeading title={t("calibration.setupWizard.irSensors.heading")} body={t("calibration.setupWizard.irSensors.body")} />
      <Surface style={{ gap: SPACING.lg }}>
        {sensors.map(({ key, ...sensor }) => (
          <SetupIrSensorRow key={key} {...sensor} />
        ))}
      </Surface>
      <AppText size="xs" tone="secondary">
        {wizard.irReading
          ? t("calibration.setupWizard.irSensors.footnote")
          : t("calibration.setupWizard.irSensors.waiting")}
      </AppText>
    </>
  );
}

export function SetupFeederStopStep({ wizard }: SetupWizardStepProps) {
  const { t } = useTranslation();
  return (
    <>
      <StepHeading title={t("calibration.setupWizard.feederStop.heading")} body={t("calibration.setupWizard.feederStop.body")} />
      <View style={{ gap: SPACING.xs }}>
        {FEEDER_STOP_GUIDE_STEPS.map((key, index) => (
          <AppText key={key} tone="secondary">
            {`${index + 1}. ${t(`calibration.setupWizard.feederStop.guide.${key}`)}`}
          </AppText>
        ))}
      </View>
      <Surface>
        <SliderField
          label={t("calibration.setupWizard.feederStop.pulseLabel")}
          description={t("calibration.setupWizard.feederStop.hint")}
          valueLabel={String(wizard.feederStopPulse)}
          numberInput={{ unit: t("units.microseconds"), min: SERVO_PULSE_MIN, max: SERVO_PULSE_MAX }}
          accessibilityLabel={t("calibration.setupWizard.feederStop.pulseLabel")}
          min={SERVO_PULSE_CENTER - FEEDER_STOP_PULSE_SLIDER_RANGE}
          max={SERVO_PULSE_CENTER + FEEDER_STOP_PULSE_SLIDER_RANGE}
          step={1}
          value={wizard.feederStopPulse}
          onValueChange={wizard.setFeederStopPulse}
        >
          <StepperRow
            value={wizard.feederStopPulse}
            min={SERVO_PULSE_MIN}
            max={SERVO_PULSE_MAX}
            bigStep={10}
            smallStep={1}
            valueLabel={String(wizard.feederStopPulse)}
            onChange={wizard.setFeederStopPulse}
          />
        </SliderField>
      </Surface>
    </>
  );
}

export function SetupFeederStep({ wizard }: SetupWizardStepProps) {
  const { t } = useTranslation();
  const percent = pulseToSignedPercent(wizard.feederSpeed, wizard.feederStopPulse);
  return (
    <>
      <StepHeading title={t("calibration.setupWizard.feeder.heading")} body={t("calibration.setupWizard.feeder.body")} />
      <Surface>
        <SliderField
          label={t("calibration.setupWizard.feeder.speedLabel")}
          description={t("calibration.setupWizard.feeder.hint")}
          valueLabel={t("calibration.setupWizard.percent", { value: percent })}
          numberInput={{ unit: t("units.percent") }}
          accessibilityLabel={t("calibration.setupWizard.feeder.speedLabel")}
          min={-100}
          max={100}
          step={1}
          value={percent}
          onValueChange={wizard.setFeederSpeedPercent}
        />
      </Surface>
    </>
  );
}

export function SetupTestStep({ wizard }: SetupWizardStepProps) {
  const { t } = useTranslation();
  const { error } = useSorter();
  const running = wizard.testState === "running";
  return (
    <>
      <StepHeading title={t("calibration.setupWizard.test.heading")} body={t("calibration.setupWizard.test.body")} />
      <Button
        icon="selfTest"
        label={running ? t("calibration.setupWizard.test.running") : t("calibration.setupWizard.test.run")}
        loading={running}
        onPress={() => void wizard.runTest()}
      />
      {wizard.testState === "passed" ? <Callout tone="success" title={t("calibration.setupWizard.test.passed")} /> : null}
      {wizard.testState === "failed" ? (
        <Callout
          tone="destructive"
          title={t("calibration.setupWizard.test.failed")}
          description={[error?.detail, t("calibration.setupWizard.test.failedHint")].filter(Boolean).join("\n")}
        />
      ) : null}
    </>
  );
}
