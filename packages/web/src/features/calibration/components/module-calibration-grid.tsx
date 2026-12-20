import {
  FIRMWARE_CONFIG_DELAY_MAX_MS,  getCalibrationKey } from "@magic-vault/shared";
import { FirmwareFeatureGate } from "@/components/firmware-feature-gate";
import { SliderField } from "@/components/slider-field";
import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { SliderNumberInput } from "@/components/slider-number-input";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  CALIBRATE_MODULE_PARAM,
  calibrateModuleElementId,
  MODULE_DELAY_FIELDS,
  MODULE_DELAY_FIRMWARE_FEATURES,
  MODULE_DELAY_SLIDER_MAX,
  PUSH_TEST_DIRECTIONS,
  PUSHER_NEUTRAL_OFFSET_WARNING_THRESHOLD,
  PUSHER_NEUTRAL_OFFSET_WARNING_THRESHOLD_PERCENT,
  SERVOS,
  sliderMax,
} from "@/lib/constants/calibration";
import type {
  SliderKey,
  ServoControlProps,
  ModuleDelayControlProps,
  PushTestControlProps,
  ModuleCalibrationGridProps,
} from "@/lib/interfaces/calibration";
import {
  DEFAULT_CALIBRATION,
  percentToPulse,
  pulseToPercent,
  SERVO_PULSE_MAX,
  SERVO_PULSE_MIN,
} from "@magic-vault/shared";
import {
  IconAlertTriangle,
  IconInfoCircle,
  IconPlayerPlay,
} from "@tabler/icons-react";
import { useEffect, useId, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function ServoControl({
  module,
  servo,
  sliderValue,
  activePosition,
  calibration,
  isLoading,
  canCalibrate,
  canTest,
  isTesting,
  showRaw,
  onControl,
  onSliderChange,
  onTest,
}: ServoControlProps) {
  const { t } = useTranslation("calibration");
  const { t: tCommon } = useTranslation("common");
  const positionLabel = (position: string) =>
    t(`moduleCalibrationGrid.positions.${position}`).toUpperCase();

  const showPusherOffsetWarning =
    servo.name === "pusher" &&
    calibration != null &&
    Math.abs(sliderValue - calibration.pusherNeutral) >
      PUSHER_NEUTRAL_OFFSET_WARNING_THRESHOLD;

  const percent = pulseToPercent(sliderValue);
  const sliderDisabled = !canCalibrate || !activePosition;
  const servoLabelId = useId();
  const editingPositionId = useId();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p id={servoLabelId} className="text-xs text-foreground/70">
          {t(servo.labelKey)}
        </p>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                aria-label={t(servo.name === "pusher" ? "moduleCalibrationGrid.testServoTooltipPusher" : "moduleCalibrationGrid.testServoTooltipGate")}
                variant="ghost"
                size="icon"
                disabled={!canTest || !calibration}
                onClick={() => onTest(module, servo.name)}
                className={cn(isTesting && "text-primary")}
              >
                <IconPlayerPlay />
              </Button>
            }
          />
          <TooltipContent>
            {t(
              servo.name === "pusher"
                ? "moduleCalibrationGrid.testServoTooltipPusher"
                : "moduleCalibrationGrid.testServoTooltipGate",
            )}
          </TooltipContent>
        </Tooltip>
      </div>

      {isLoading ? (
        <div className="flex w-full">
          {servo.positions.map((position) => (
            <div key={position} className="flex h-5 flex-1 items-center justify-center">
              <Skeleton className="h-3.5 w-10" />
            </div>
          ))}
        </div>
      ) : calibration ? (
        <div className="flex w-full">
          {servo.positions.map((position) => {
            const key = getCalibrationKey(servo.name, position);
            if (!key) return null;
            return (
              <p
                key={position}
                className="flex-1 text-center text-sm font-bold"
              >
                {showRaw
                  ? calibration[key]
                  : `${pulseToPercent(calibration[key])}%`}
              </p>
            );
          })}
        </div>
      ) : null}

      <ButtonGroup className="w-full">
        {servo.positions.map((position) => (
          <Button
            key={position}
            variant={
              activePosition === position ? "outline-selected" : "outline"
            }
            aria-pressed={activePosition === position}
            disabled={!canCalibrate}
            onClick={() => onControl(module, servo.name, position)}
            className="flex-1"
          >
            {positionLabel(position)}
          </Button>
        ))}
      </ButtonGroup>

      {showPusherOffsetWarning && (
        <Callout variant="warning" icon={IconAlertTriangle}>
          {t("moduleCalibrationGrid.pusherOffsetWarning", {
            percent: PUSHER_NEUTRAL_OFFSET_WARNING_THRESHOLD_PERCENT,
          })}
        </Callout>
      )}

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span id={editingPositionId} className="text-xs text-foreground/70">
            {activePosition
              ? t("moduleCalibrationGrid.editingPosition", {
                  position: positionLabel(activePosition),
                })
              : t("moduleCalibrationGrid.noPositionSelected")}
          </span>
          <span className="flex items-center gap-1.5">
            <SliderNumberInput
              ariaLabelledBy={`${servoLabelId} ${editingPositionId}`}
              value={percent}
              min={0}
              max={100}
              unit={tCommon("units.percent")}
              disabled={sliderDisabled}
              onCommit={(typed) =>
                onSliderChange(module, servo.name, percentToPulse(typed))
              }
            />
            <Tooltip>
              <TooltipTrigger
                aria-label={t("moduleCalibrationGrid.percentSliderTooltip")}
                className="rounded-sm text-foreground/70 hover:text-foreground transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <IconInfoCircle className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                {t("moduleCalibrationGrid.percentSliderTooltip")}
              </TooltipContent>
            </Tooltip>
          </span>
        </div>
        <Slider
          aria-labelledby={`${servoLabelId} ${editingPositionId}`}
          min={0}
          max={100}
          step={1}
          disabled={sliderDisabled}
          value={percent}
          onValueChange={(value) =>
            onSliderChange(module, servo.name, percentToPulse(value))
          }
        />
      </div>

      {showRaw && (
        <ButtonGroup className="w-full">
          <Button
            variant="outline"
            disabled={sliderDisabled || sliderValue <= SERVO_PULSE_MIN}
            onClick={() =>
              onSliderChange(
                module,
                servo.name,
                Math.max(SERVO_PULSE_MIN, sliderValue - 10),
              )
            }
            className="px-2 text-xs"
          >
            -10
          </Button>
          <Button
            variant="outline"
            disabled={sliderDisabled || sliderValue <= SERVO_PULSE_MIN}
            onClick={() => onSliderChange(module, servo.name, sliderValue - 1)}
            className="px-2"
            aria-label={t("setupWizard.nudgeDown")}
          >
            -
          </Button>
          <Tooltip>
            <TooltipTrigger
              render={
                <div className="flex flex-row flex-1 bg-card border-y justify-between px-2 items-center">
                  <p className="text-xs text-foreground/70">
                    {SERVO_PULSE_MIN}
                  </p>
                  <p className="font-bold text-sm">{sliderValue}</p>
                  <p className="text-xs text-foreground/70">
                    {SERVO_PULSE_MAX}
                  </p>
                </div>
              }
            />
            <TooltipContent>
              {t("moduleCalibrationGrid.rawPulseTooltip")}
            </TooltipContent>
          </Tooltip>
          <Button
            variant="outline"
            disabled={sliderDisabled || sliderValue >= SERVO_PULSE_MAX}
            onClick={() => onSliderChange(module, servo.name, sliderValue + 1)}
            className="px-2"
            aria-label={t("setupWizard.nudgeUp")}
          >
            +
          </Button>
          <Button
            variant="outline"
            disabled={sliderDisabled || sliderValue >= SERVO_PULSE_MAX}
            onClick={() =>
              onSliderChange(
                module,
                servo.name,
                Math.min(SERVO_PULSE_MAX, sliderValue + 10),
              )
            }
            className="px-2 text-xs"
          >
            +10
          </Button>
        </ButtonGroup>
      )}
    </div>
  );
}

export function ModuleDelayControl({
  module,
  field,
  value,
  canEdit,
  onChange,
}: ModuleDelayControlProps) {
  const { t } = useTranslation("calibration");
  const { t: tCommon } = useTranslation("common");
  const feature = MODULE_DELAY_FIRMWARE_FEATURES[field];
  const slider = (
    <SliderField
      label={t(`moduleCalibrationGrid.${field}Label`)}
      description={t(`moduleCalibrationGrid.${field}Description`)}
      valueLabel={t("msValue", { value })}
      numberInput={{
        unit: tCommon("units.milliseconds"),
        max: FIRMWARE_CONFIG_DELAY_MAX_MS,
      }}
      min={0}
      max={sliderMax(value, MODULE_DELAY_SLIDER_MAX[field])}
      step={10}
      disabled={!canEdit}
      value={value}
      onValueChange={(v) => onChange(module, field, v)}
    />
  );
  if (!feature) return slider;
  return <FirmwareFeatureGate feature={feature}>{slider}</FirmwareFeatureGate>;
}

export function PushTestControl({
  module,
  isReady,
  isTesting,
  onTest,
}: PushTestControlProps) {
  const { t } = useTranslation("calibration");
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium">
          {t("moduleCalibrationGrid.pushTestLabel")}
        </p>
        <Tooltip>
          <TooltipTrigger
            aria-label={t("moduleCalibrationGrid.pushTestTooltip")}
            className="text-foreground/70 hover:text-foreground transition-colors"
          >
            <IconInfoCircle className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            {t("moduleCalibrationGrid.pushTestTooltip")}
          </TooltipContent>
        </Tooltip>
      </div>
      <ButtonGroup className="w-full">
        {PUSH_TEST_DIRECTIONS.map((direction) => (
          <Button
            key={direction}
            variant="outline"
            disabled={!isReady || isTesting}
            onClick={() => onTest(module, direction)}
            className="flex-1"
          >
            <IconPlayerPlay />
            {t(`moduleCalibrationGrid.positions.${direction}`).toUpperCase()}
          </Button>
        ))}
      </ButtonGroup>
    </div>
  );
}

export function ModuleCalibrationGrid({
  modules,
  configs,
  active,
  sliderValues,
  moduleDelayValues,
  pendingCalibration,
  isLoading,
  canEditTimings,
  canTestServos,
  isReady,
  canCalibrate,
  onControl,
  onSliderChange,
  onModuleDelayChange,
  testingServos,
  onTest,
  pushTestingModule,
  onPushTest,
}: ModuleCalibrationGridProps) {
  const { t } = useTranslation("calibration");
  const [searchParams] = useSearchParams();
  const requestedModule = Number(searchParams.get(CALIBRATE_MODULE_PARAM));

  useEffect(() => {
    if (!requestedModule || isLoading) return;
    const element = document.getElementById(
      calibrateModuleElementId(requestedModule),
    );
    element?.scrollIntoView({ block: "center" });
    element?.focus({ preventScroll: true });
  }, [requestedModule, isLoading]);
  const [rawModeByModule, setRawModeByModule] = useState<
    Record<number, boolean>
  >({});

  return (
    <div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
      data-tour="module-calibration-grid"
    >
      {modules.map((module) => {
        const cal = configs.find((c) => c.moduleNumber === module)?.calibration;
        const effectiveCal = cal
          ? { ...cal, ...pendingCalibration[module] }
          : cal;
        const showRaw = rawModeByModule[module] ?? false;
        return (
          <div
            key={module}
            id={calibrateModuleElementId(module)}
            tabIndex={-1}
            className={cn(
              "flex flex-col gap-5 md:gap-2 rounded-lg bg-foreground/6 p-3 outline-none",
              requestedModule === module && "ring-2 ring-ring",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-semibold">
                {t("moduleLabel", { module })}
              </h3>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium">
                  {t("moduleCalibrationGrid.rawPulseToggleLabel")}
                </span>
                <Tooltip>
                  <TooltipTrigger
                    aria-label={t("moduleCalibrationGrid.rawPulseTooltip")}
                    className="text-foreground/70 hover:text-foreground transition-colors"
                  >
                    <IconInfoCircle className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    {t("moduleCalibrationGrid.rawPulseTooltip")}
                  </TooltipContent>
                </Tooltip>
                <Switch
                  aria-label={t("moduleCalibrationGrid.rawPulseToggleLabel")}
                  checked={showRaw}
                  onCheckedChange={(checked) =>
                    setRawModeByModule((prev) => ({
                      ...prev,
                      [module]: checked,
                    }))
                  }
                />
              </div>
            </div>
            {SERVOS.map((servo) => {
              const sliderKey = `${module}:${servo.name}` as SliderKey;
              return (
                <ServoControl
                  key={servo.name}
                  module={module}
                  servo={servo}
                  sliderValue={sliderValues[sliderKey] ?? 307}
                  activePosition={active[sliderKey]}
                  calibration={effectiveCal}
                  isLoading={isLoading}
                  canCalibrate={canCalibrate}
                  canTest={canTestServos}
                  isTesting={testingServos[sliderKey] ?? false}
                  showRaw={showRaw}
                  onControl={onControl}
                  onSliderChange={onSliderChange}
                  onTest={onTest}
                />
              );
            })}
            {MODULE_DELAY_FIELDS.map((field) => (
              <ModuleDelayControl
                key={field}
                module={module}
                field={field}
                value={
                  moduleDelayValues[module]?.[field] ??
                  DEFAULT_CALIBRATION[field]
                }
                canEdit={canEditTimings}
                onChange={onModuleDelayChange}
              />
            ))}
            <PushTestControl
              module={module}
              isReady={isReady}
              isTesting={pushTestingModule !== null}
              onTest={onPushTest}
            />
          </div>
        );
      })}
    </div>
  );
}
