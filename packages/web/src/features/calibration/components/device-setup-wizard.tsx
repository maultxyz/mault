import { Progress } from "@/components/ui/progress";
import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { SliderNumberInput } from "@/components/slider-number-input";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useSorterSetupForm } from "@/features/calibration/api/use-sorter-setup-form";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useLatestFirmwareVersion } from "@/hooks/use-latest-firmware-version";
import { Controller } from "react-hook-form";
import {
  saveDevice,
  writeDeviceToCache,
} from "@/features/calibration/api/devices";
import { useDevice } from "@/features/calibration/api/use-device";
import { DetectModulesButton } from "@/features/calibration/components/detect-modules-button";
import { useFeederConfig } from "@/features/calibration/api/use-feeder-config";
import { useModuleConfigs } from "@/features/calibration/api/use-module-configs";
import { useModuleCountConfig } from "@/features/calibration/api/use-module-count-config";
import { useSetupWizard } from "@/features/calibration/api/use-setup-wizard";
import {
  ModuleDelayControl,
  PushTestControl,
} from "@/features/calibration/components/module-calibration-grid";
import { useOrg } from "@/features/companies/api/use-organization";
import { useResetToNeutral } from "@/features/scanner/api/use-reset-to-neutral";
import { useSerial } from "@/features/scanner/api/use-serial";
import {
  emptySetupIrSeen,
  FEEDER_STOP_GUIDE_STEPS,
  FEEDER_STOP_PULSE_SLIDER_RANGE,
  MODULE_DELAY_FIELDS,
  PUSHER_SUGGESTED_OFFSET_PERCENT,
  SETUP_INTRO_PARTS,
  SETUP_SERVO_POSITIONS,
  CAMERA_SETTINGS_PATH,
} from "@/lib/constants/calibration";
import {
  CALIBRATION_PREVIEW_DEBOUNCE_MS,
  SETUP_IR_POLL_MS,
  SETUP_IR_RESPONSE_TIMEOUT_MS,
} from "@/lib/constants/timing";
import type {
  ReadIrResponse,
  SetupControlPanelProps,
  SetupFeederSpeedAnchor,
  SetupIrReading,
  SetupIrSeen,
  SetupIrSensor,
  SetupIrSensorRowProps,
  SetupServoStepProps,
  SetupStepHeadingProps,
  SetupTestState,
  SetupWizardStep,
  ModuleDelayField,
} from "@/lib/interfaces/calibration";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import { useNavigate } from "react-router-dom";
import { SORTING_RULES_PATH } from "@/lib/constants/bins";
import { cn } from "@/lib/utils";
import {
  CHANNEL_OFFSET,
  DEVICE_NAME_MAX_LENGTH,
  isFirmwareVersionOutdated,
  DEFAULT_CALIBRATION,
  DEFAULT_CHANNEL_LAYOUT,
  pulseToPercent,
  percentToPulse,
  pulseToSignedPercent,
  recenterSpeedPulse,
  SERVO_PULSE_CENTER,
  SERVO_PULSE_MAX,
  SERVO_PULSE_MIN,
  type ServoCalibration,
  signedPercentToPulse,
  moduleSetConfigCommands,
} from "@magic-vault/shared";
import {
  IconAlertTriangle,
  IconCheck,
  IconCircleCheck,
  IconLoader2,
  IconMinus,
  IconPlayerPlay,
  IconPlus,
} from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";

function buildSteps(
  moduleCount: number,
  isOffline: boolean,
  includesSorterStep: boolean,
): SetupWizardStep[] {
  const steps: SetupWizardStep[] = [
    ...(includesSorterStep ? [{ kind: "sorter" } as const] : []),
    { kind: "intro" },
    { kind: "moduleCount" },
  ];
  for (let module = 1; module <= moduleCount; module++) {
    for (const position of SETUP_SERVO_POSITIONS) {
      steps.push({ kind: "servo", module, position });
    }
    steps.push({ kind: "moduleDelays", module });
  }
  if (isOffline) steps.push({ kind: "feederStop" }, { kind: "feeder" });
  else
    steps.push(
      { kind: "irSensors" },
      { kind: "feederStop" },
      { kind: "feeder" },
      { kind: "test" },
    );
  return steps;
}

export function DeviceSetupWizard() {
  const { t } = useTranslation("calibration");
  const { t: tCommon } = useTranslation("common");
  const feederStopSliderLabelId = useId();
  const feederSpeedSliderLabelId = useId();
  const sorterNameId = useId();
  const autoConnectId = useId();
  const autoConnectHintId = useId();
  const isConnectFlowEnabled = useFeatureFlag("sorterConnectFlow");
  const latestFirmwareVersion = useLatestFirmwareVersion();
  const toast = useStationToast();
  const navigate = useNavigate();
  const { isOpen, isOffline, close } = useSetupWizard();
  const device = useDevice();
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const {
    sendCommand,
    sendRequest,
    sendTest,
    sendPushTest,
    runTest,
    isReady,
    isConnected,
    firmwareVersion,
  } = useSerial();
  const sorterSetup = useSorterSetupForm(device);
  const isFirmwareOutdated = isFirmwareVersionOutdated(firmwareVersion, latestFirmwareVersion);
  const { resetToNeutral } = useResetToNeutral();
  const { configs, saveConfig, moveServo } = useModuleConfigs();
  const {
    feederConfig,
    saveConfig: saveFeederConfig,
    previewSpeed,
  } = useFeederConfig();
  const moduleCount = useModuleCountConfig();

  const [stepIndex, setStepIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<number, ServoCalibration>>({});
  const [feederSpeed, setFeederSpeed] = useState(feederConfig.speed);
  const [feederStopPulse, setFeederStopPulse] = useState(
    device?.feederStopPulse ?? SERVO_PULSE_CENTER,
  );
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [testState, setTestState] = useState<SetupTestState>("idle");
  const [testError, setTestError] = useState<string | null>(null);
  const [irReading, setIrReading] = useState<SetupIrReading | null>(null);
  const [irSeen, setIrSeen] = useState<SetupIrSeen>(emptySetupIrSeen);
  const [pushTestingModule, setPushTestingModule] = useState<number | null>(
    null,
  );
  const servoDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feederDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feederSpeedAnchorRef = useRef<SetupFeederSpeedAnchor | null>(null);

  const steps = useMemo(
    () =>
      buildSteps(
        moduleCount.displayCount,
        isOffline,
        isConnectFlowEnabled && !isOffline && !!device?.guid,
      ),
    [moduleCount.displayCount, isOffline, isConnectFlowEnabled, device?.guid],
  );
  const step = steps[Math.min(stepIndex, steps.length - 1)];

  const calibrationFor = useCallback(
    (module: number): ServoCalibration =>
      drafts[module] ??
      configs.find((c) => c.moduleNumber === module)?.calibration ??
      DEFAULT_CALIBRATION,
    [drafts, configs],
  );

  const latest = useRef({
    feederSpeed: feederConfig.speed,
    feederStopPulse: device?.feederStopPulse ?? SERVO_PULSE_CENTER,
    channelLayout: device?.channelLayout ?? DEFAULT_CHANNEL_LAYOUT,
    step,
    calibrationFor,
    moveServo,
    sendRequest,
  });
  latest.current = {
    feederSpeed: feederConfig.speed,
    feederStopPulse: device?.feederStopPulse ?? SERVO_PULSE_CENTER,
    channelLayout: device?.channelLayout ?? DEFAULT_CHANNEL_LAYOUT,
    step,
    calibrationFor,
    moveServo,
    sendRequest,
  };

  useEffect(() => {
    if (!isOpen) return;
    const current = latest.current;
    setStepIndex(0);
    setDrafts({});
    feederSpeedAnchorRef.current = null;
    setFeederSpeed(current.feederSpeed);
    setFeederStopPulse(current.feederStopPulse);
    setTestState("idle");
    setTestError(null);
    setIrReading(null);
    setIrSeen(emptySetupIrSeen());
    void current.sendRequest({
      setChannelOffset: CHANNEL_OFFSET[current.channelLayout],
    });
  }, [isOpen]);

  useEffect(() => {
    const current = latest.current;
    if (!isOpen || current.step.kind !== "servo") return;
    const { module, position } = current.step;
    current.moveServo(
      module,
      position.servo,
      current.calibrationFor(module)[position.calKey],
    );
  }, [isOpen, stepIndex]);

  useEffect(() => {
    if (!isOpen || step.kind !== "irSensors") return;
    let cancelled = false;
    let busy = false;
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const { line } = await sendRequest(
          { readIR: true },
          SETUP_IR_RESPONSE_TIMEOUT_MS,
        );
        if (cancelled || !line) return;
        const parsed = JSON.parse(line) as ReadIrResponse;
        if (!Array.isArray(parsed.ir)) return;
        const reading: SetupIrReading = {
          modules: (parsed.ir as unknown[]).map(Boolean),
          hopper: parsed.hopper === true,
        };
        setIrReading(reading);
        setIrSeen((prev) => {
          const modules = new Set(prev.modules);
          reading.modules.forEach(
            (present, i) => present && modules.add(i + 1),
          );
          return { modules, hopper: prev.hopper || reading.hopper };
        });
      } catch {
      } finally {
        busy = false;
      }
    };
    void poll();
    const id = setInterval(() => void poll(), SETUP_IR_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [isOpen, step.kind, sendRequest]);

  const handleServoChange = (value: number) => {
    if (step.kind !== "servo") return;
    const { module, position } = step;
    setDrafts((prev) => ({
      ...prev,
      [module]: { ...calibrationFor(module), [position.calKey]: value },
    }));
    if (servoDebounceRef.current) clearTimeout(servoDebounceRef.current);
    servoDebounceRef.current = setTimeout(
      () => moveServo(module, position.servo, value),
      CALIBRATION_PREVIEW_DEBOUNCE_MS,
    );
  };

  const handleDelayChange = (
    module: number,
    field: ModuleDelayField,
    value: number,
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [module]: { ...calibrationFor(module), [field]: value },
    }));
  };

  const handlePushTest = async (
    module: number,
    direction: "left" | "right",
  ) => {
    setPushTestingModule(module);
    try {
      const cal = calibrationFor(module);
      for (const command of moduleSetConfigCommands(module, cal, firmwareVersion)) {
        await sendRequest(command);
      }
      if (!(await resetToNeutral())) return;
      const response = await sendPushTest({
        module,
        direction,
        paddleOpenDelay: cal.paddleOpenDelay,
        pusherHoldDuration: cal.pusherHoldDuration,
        paddleCloseDelay: cal.paddleCloseDelay,
      });
      if (!response) {
        toast.error(t("useCalibrationPage.toasts.pushTestFailed"), {
          description: t("toasts.noResponse"),
        });
      } else if (typeof response === "object" && "error" in response) {
        const error = (response as { error: string }).error;
        toast.error(t("useCalibrationPage.toasts.pushTestFailed"), {
          description:
            error === "unknown command"
              ? t("useCalibrationPage.toasts.pushTestUnsupported")
              : error,
        });
      }
    } finally {
      setPushTestingModule(null);
    }
  };

  const handleFeederStopChange = (pulse: number) => {
    const clamped = Math.min(SERVO_PULSE_MAX, Math.max(SERVO_PULSE_MIN, pulse));
    const anchor = feederSpeedAnchorRef.current ?? {
      center: feederStopPulse,
      speed: feederSpeed,
    };
    feederSpeedAnchorRef.current = anchor;
    setFeederSpeed(recenterSpeedPulse(anchor.speed, anchor.center, clamped));
    setFeederStopPulse(clamped);
    if (feederDebounceRef.current) clearTimeout(feederDebounceRef.current);
    feederDebounceRef.current = setTimeout(
      () => previewSpeed(clamped),
      CALIBRATION_PREVIEW_DEBOUNCE_MS,
    );
  };

  const saveFeederStopPulse = async () => {
    if (!device?.guid) return;
    const current = device.feederStopPulse ?? SERVO_PULSE_CENTER;
    if (feederStopPulse === current) return;
    const result = await saveDevice(device.guid, {
      feederStopPulse,
    }).catch(() => null);
    if (!result?.success || !result.data) {
      toast.error(t("setupWizard.feederStop.saveFailed"));
      return;
    }
    const saved = result.data;
    writeDeviceToCache(queryClient, activeOrg?.id, saved);
  };

  const handleFeederChange = (signedPercent: number) => {
    const pulse = signedPercentToPulse(signedPercent, feederStopPulse);
    feederSpeedAnchorRef.current = null;
    setFeederSpeed(pulse);
    if (feederDebounceRef.current) clearTimeout(feederDebounceRef.current);
    feederDebounceRef.current = setTimeout(
      () => previewSpeed(pulse),
      CALIBRATION_PREVIEW_DEBOUNCE_MS,
    );
  };

  const leaveStep = async () => {
    if (step.kind === "moduleCount" && moduleCount.isDirty) {
      await moduleCount.commit();
    }
    if (step.kind === "servo") {
      const next = steps[stepIndex + 1];
      const { module, position } = step;
      const cal = calibrationFor(module);
      const servoDone =
        next?.kind !== "servo" ||
        next.module !== module ||
        next.position.servo !== position.servo;
      if (servoDone) moveServo(module, position.servo, cal[position.restKey]);
    }
    if (step.kind === "moduleDelays") {
      await saveConfig(step.module, calibrationFor(step.module));
    }
    if (step.kind === "feederStop") {
      void sendCommand(JSON.stringify({ feederStop: true }));
      await saveFeederStopPulse();
    }
    if (step.kind === "feeder") {
      void sendCommand(JSON.stringify({ feederStop: true }));
      await saveFeederConfig({ ...feederConfig, speed: feederSpeed });
    }
  };

  const handleNext = async () => {
    setIsAdvancing(true);
    try {
      if (step.kind === "sorter" && !(await sorterSetup.save())) return;
      await leaveStep();
      setStepIndex((i) => Math.min(i + 1, steps.length - 1));
    } finally {
      setIsAdvancing(false);
    }
  };

  const handleBack = () => setStepIndex((i) => Math.max(i - 1, 0));

  const handleRunTest = async () => {
    setTestState("running");
    setTestError(null);
    const { ok, error } = await sendTest();
    setTestState(ok ? "passed" : "failed");
    setTestError(ok ? null : error);
  };

  const markSetupComplete = async (): Promise<boolean> => {
    if (!device?.guid) return true;
    const result = await saveDevice(device.guid, {
      setupCompleted: true,
    }).catch(() => null);
    if (!result?.success || !result.data) {
      toast.error(t("setupWizard.completeFailed"));
      return false;
    }
    const saved = result.data;
    writeDeviceToCache(queryClient, activeOrg?.id, saved);
    return true;
  };

  const handleFinish = async () => {
    if (!(await markSetupComplete())) return;
    close();
    toast.success(t("setupWizard.finished.title"), {
      description: t("setupWizard.finished.description"),
      action: {
        label: t("setupWizard.finished.cameraSettings"),
        onClick: () => navigate(CAMERA_SETTINGS_PATH),
      },
      cancel: {
        label: t("setupWizard.finished.sortingRules"),
        onClick: () => navigate(SORTING_RULES_PATH),
      },
    });
  };

  const handleSkip = async () => {
    void sendCommand(JSON.stringify({ feederStop: true }));
    if (await markSetupComplete()) close();
    if (!isReady && !isOffline) void runTest();
  };

  const isLast = stepIndex === steps.length - 1;
  const progress = ((stepIndex + 1) / steps.length) * 100;

  const sectionLabel =
    step.kind === "servo"
      ? t("setupWizard.sections.module", {
          module: step.module,
          total: moduleCount.displayCount,
          servo: t(`servos.${step.position.servo}.label`),
        })
      : step.kind === "moduleDelays"
        ? t("setupWizard.sections.moduleDelays", {
            module: step.module,
            total: moduleCount.displayCount,
          })
        : t(`setupWizard.sections.${step.kind}`);

  return (
    <DynamicDialog
      open={isOpen}
      onOpenChange={() => {}}
      dismissible={false}
      className="sm:max-w-xl"
      title={t("setupWizard.title")}
      description={sectionLabel}
      footerClassName="flex-row items-center"
      footer={
        <>
          <Button variant="ghost" className="mr-auto" onClick={handleSkip}>
            {t("setupWizard.skip")}
          </Button>
          <Button
            variant="outline"
            disabled={stepIndex === 0 || isAdvancing || testState === "running"}
            onClick={handleBack}
          >
            {t("setupWizard.back")}
          </Button>
          {isLast ? (
            <Button
              disabled={!isOffline && testState !== "passed"}
              onClick={handleFinish}
            >
              <IconCheck />
              {t("setupWizard.finish")}
            </Button>
          ) : (
            <Button disabled={isAdvancing} onClick={handleNext}>
              {isAdvancing && <IconLoader2 className="animate-spin" />}
              {t("setupWizard.next")}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <Progress decorative value={progress} />
        <p className="self-end text-xs text-foreground/70">
          {t("setupWizard.stepCounter", {
            current: stepIndex + 1,
            total: steps.length,
          })}
        </p>
      </div>

      {isOffline && (
        <Callout
          variant="warning"
          icon={IconAlertTriangle}
          title={t("offlineCalibration.activeTitle")}
        >
          {t("offlineCalibration.wizardBody")}
        </Callout>
      )}

      <div className="flex min-h-80 flex-col gap-4 overflow-y-auto py-1 text-sm">
        {step.kind === "sorter" && (
          <>
            <StepHeading
              title={t("setupWizard.sorter.heading")}
              body={t("setupWizard.sorter.body")}
            />
            <Controller
              control={sorterSetup.form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={!!fieldState.error}>
                  <FieldLabel htmlFor={sorterNameId}>
                    {t("setupWizard.sorter.name")}
                  </FieldLabel>
                  <Input
                    id={sorterNameId}
                    autoFocus
                    maxLength={DEVICE_NAME_MAX_LENGTH}
                    aria-invalid={!!fieldState.error}
                    {...field}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={sorterSetup.form.control}
              name="autoConnect"
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Switch
                    id={autoConnectId}
                    checked={field.value}
                    aria-describedby={autoConnectHintId}
                    onCheckedChange={field.onChange}
                  />
                  <FieldContent>
                    <FieldLabel htmlFor={autoConnectId}>
                      {t("setupWizard.sorter.autoConnect")}
                    </FieldLabel>
                    <FieldDescription id={autoConnectHintId}>
                      {t("setupWizard.sorter.autoConnectDescription")}
                    </FieldDescription>
                  </FieldContent>
                </Field>
              )}
            />
            {isFirmwareOutdated ? (
              <Callout
                variant="warning"
                icon={IconAlertTriangle}
                title={t("setupWizard.sorter.firmwareOutdatedTitle", {
                  version: firmwareVersion,
                  latest: latestFirmwareVersion,
                })}
              >
                {t("setupWizard.sorter.firmwareOutdatedBody")}
              </Callout>
            ) : (
              firmwareVersion && (
                <p className="text-xs text-foreground/70">
                  {t("setupWizard.sorter.firmwareCurrent", { version: firmwareVersion })}
                </p>
              )
            )}
          </>
        )}

        {step.kind === "intro" && (
          <>
            <StepHeading
              title={t("setupWizard.intro.heading")}
              body={t("setupWizard.intro.body")}
            />
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-foreground/70">
                {t("setupWizard.partsHeading")}
              </p>
              <ul className="flex flex-col gap-2.5">
                {SETUP_INTRO_PARTS.map(({ key, icon: PartIcon }) => (
                  <li key={key} className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                      <PartIcon className="size-4" />
                    </span>
                    <span className="flex flex-col">
                      <span className="font-medium">
                        {t(`setupWizard.intro.parts.${key}.name`)}
                      </span>
                      <span className="text-foreground/70">
                        {t(`setupWizard.intro.parts.${key}.desc`)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-foreground/70">
              {t("setupWizard.intro.skipNote")}
            </p>
          </>
        )}

        {step.kind === "moduleCount" && (
          <>
            <StepHeading
              title={t("setupWizard.moduleCount.heading")}
              body={t("setupWizard.moduleCount.body")}
            />
            <ControlPanel>
              <div className="flex items-center gap-1.5">
                <Select
                  value={String(moduleCount.displayCount)}
                  onValueChange={(value) => moduleCount.stage(Number(value))}
                >
                  <SelectTrigger
                    className="w-40"
                    aria-label={t("moduleCountStepper.label")}
                  >
                    <SelectValue>
                      {t("moduleCountStepper.value", {
                        count: moduleCount.displayCount,
                      })}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {moduleCount.options.map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {t("moduleCountStepper.value", { count: n })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <DetectModulesButton />
              </div>
            </ControlPanel>
          </>
        )}

        {step.kind === "servo" && (
          <ServoStep
            servo={step.position.servo}
            currentKey={step.position.calKey}
            value={calibrationFor(step.module)[step.position.calKey]}
            onChange={handleServoChange}
          />
        )}

        {step.kind === "moduleDelays" && (
          <>
            <StepHeading
              title={t("setupWizard.moduleDelays.heading")}
              body={t("setupWizard.moduleDelays.body")}
            />
            <div className="flex flex-col gap-4 md:gap-2 rounded-lg bg-foreground/6 p-4">
              {MODULE_DELAY_FIELDS.map((field) => (
                <ModuleDelayControl
                  key={field}
                  module={step.module}
                  field={field}
                  value={calibrationFor(step.module)[field]}
                  canEdit
                  onChange={handleDelayChange}
                />
              ))}
              <PushTestControl
                module={step.module}
                isReady={isConnected && !isOffline}
                isTesting={pushTestingModule !== null}
                onTest={(module, direction) =>
                  void handlePushTest(module, direction)
                }
              />
            </div>
            <p className="text-xs text-foreground/70">
              {isOffline
                ? t("setupWizard.moduleDelays.offlineHint")
                : t("setupWizard.moduleDelays.testHint")}
            </p>
          </>
        )}

        {step.kind === "irSensors" && (
          <>
            <StepHeading
              title={t("setupWizard.irSensors.heading")}
              body={t("setupWizard.irSensors.body")}
            />
            <div className="flex flex-col divide-y divide-border rounded-lg bg-foreground/6">
              {[
                ...Array.from(
                  { length: moduleCount.displayCount },
                  (_, i): SetupIrSensor => ({
                    key: `module-${i + 1}`,
                    label: t("setupWizard.irSensors.moduleSensor", {
                      module: i + 1,
                    }),
                    hint: t("setupWizard.irSensors.moduleHint"),
                    present: irReading?.modules[i] ?? false,
                    seen: irSeen.modules.has(i + 1),
                  }),
                ),
                {
                  key: "hopper",
                  label: t("setupWizard.irSensors.hopperSensor"),
                  hint: t("setupWizard.irSensors.hopperHint"),
                  present: irReading?.hopper ?? false,
                  seen: irSeen.hopper,
                },
              ].map((sensor) => (
                <IrSensorRow {...sensor} />
              ))}
            </div>
            <p className="text-xs text-foreground/70">
              {irReading
                ? t("setupWizard.irSensors.footnote")
                : t("setupWizard.irSensors.waiting")}
            </p>
          </>
        )}

        {step.kind === "feederStop" && (
          <>
            <StepHeading
              title={t("setupWizard.feederStop.heading")}
              body={t("setupWizard.feederStop.body")}
            />
            <ol className="flex list-inside list-decimal flex-col gap-1 text-sm text-foreground/70">
              {FEEDER_STOP_GUIDE_STEPS.map((key) => (
                <li key={key}>{t(`setupWizard.feederStop.guide.${key}`)}</li>
              ))}
            </ol>
            <ControlPanel
              label={t("setupWizard.feederStop.pulseLabel")}
              value={String(feederStopPulse)}
              valueInput={
                <SliderNumberInput
                  ariaLabelledBy={feederStopSliderLabelId}
                  value={feederStopPulse}
                  min={SERVO_PULSE_MIN}
                  max={SERVO_PULSE_MAX}
                  unit={tCommon("units.microseconds")}
                  onCommit={handleFeederStopChange}
                />
              }
              hint={t("setupWizard.feederStop.hint")}
            >
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("setupWizard.nudgeDown")}
                  onClick={() => handleFeederStopChange(feederStopPulse - 1)}
                >
                  <IconMinus />
                </Button>
                <span id={feederStopSliderLabelId} className="sr-only">
                  {t("setupWizard.feederStop.pulseLabel")}
                </span>
                <Slider
                  aria-labelledby={feederStopSliderLabelId}
                  min={SERVO_PULSE_CENTER - FEEDER_STOP_PULSE_SLIDER_RANGE}
                  max={SERVO_PULSE_CENTER + FEEDER_STOP_PULSE_SLIDER_RANGE}
                  step={1}
                  value={feederStopPulse}
                  onValueChange={handleFeederStopChange}
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("setupWizard.nudgeUp")}
                  onClick={() => handleFeederStopChange(feederStopPulse + 1)}
                >
                  <IconPlus />
                </Button>
              </div>
            </ControlPanel>
          </>
        )}

        {step.kind === "feeder" && (
          <>
            <StepHeading
              title={t("setupWizard.feeder.heading")}
              body={t("setupWizard.feeder.body")}
            />
            <ControlPanel
              label={t("setupWizard.feeder.speedLabel")}
              value={t("setupWizard.percent", {
                value: pulseToSignedPercent(feederSpeed, feederStopPulse),
              })}
              valueInput={
                <SliderNumberInput
                  ariaLabelledBy={feederSpeedSliderLabelId}
                  value={pulseToSignedPercent(feederSpeed, feederStopPulse)}
                  min={-100}
                  max={100}
                  unit={tCommon("units.percent")}
                  onCommit={handleFeederChange}
                />
              }
              hint={t("setupWizard.feeder.hint")}
            >
              <span id={feederSpeedSliderLabelId} className="sr-only">
                {t("setupWizard.feeder.speedLabel")}
              </span>
              <Slider
                aria-labelledby={feederSpeedSliderLabelId}
                min={-100}
                max={100}
                step={1}
                value={pulseToSignedPercent(feederSpeed, feederStopPulse)}
                onValueChange={handleFeederChange}
              />
            </ControlPanel>
          </>
        )}

        {step.kind === "test" && (
          <>
            <StepHeading
              title={t("setupWizard.test.heading")}
              body={t("setupWizard.test.body")}
            />
            <Button
              className="self-start"
              disabled={testState === "running"}
              onClick={handleRunTest}
            >
              {testState === "running" ? (
                <IconLoader2 className="animate-spin" />
              ) : (
                <IconPlayerPlay />
              )}
              {testState === "running"
                ? t("setupWizard.test.running")
                : t("setupWizard.test.run")}
            </Button>
            {testState === "passed" && (
              <Callout
                variant="success"
                icon={IconCircleCheck}
                title={t("setupWizard.test.passed")}
              />
            )}
            {testState === "failed" && (
              <Callout
                variant="error"
                icon={IconAlertTriangle}
                title={t("setupWizard.test.failed")}
              >
                {testError && <p>{testError}</p>}
                <p>{t("setupWizard.test.failedHint")}</p>
              </Callout>
            )}
          </>
        )}
      </div>
    </DynamicDialog>
  );
}

function StepHeading({ title, body }: SetupStepHeadingProps) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="font-heading text-base font-semibold">{title}</h3>
      {body && <p className="text-foreground/70">{body}</p>}
    </div>
  );
}

function IrSensorRow({ label, hint, present, seen }: SetupIrSensorRowProps) {
  const { t } = useTranslation("calibration");
  return (
    <div className="flex items-center gap-3 p-3">
      <span
        className={cn(
          "size-2.5 shrink-0 rounded-full transition-colors",
          present ? "bg-primary" : "bg-muted-foreground/40",
        )}
      />
      <span className="flex flex-1 flex-col">
        <span className="font-medium">{label}</span>
        <span className="text-xs text-foreground/70">{hint}</span>
      </span>
      <span aria-live="polite" className="text-xs text-foreground/70">
        {present
          ? t("setupWizard.irSensors.present")
          : t("setupWizard.irSensors.clear")}
      </span>
      {seen ? (
        <IconCircleCheck
          className="size-5 shrink-0 text-primary"
          role="img"
          aria-label={t("setupWizard.irSensors.verified")}
        />
      ) : (
        <span
          aria-hidden
          className="size-4.5 shrink-0 rounded-full border border-dashed border-foreground/60"
        />
      )}
    </div>
  );
}

function ControlPanel({
  label,
  value,
  valueInput,
  hint,
  children,
}: SetupControlPanelProps) {
  return (
    <div className="flex flex-col gap-3 md:gap-2 rounded-lg bg-foreground/6 p-4">
      {(label || value) && (
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium text-foreground/70">
            {label}
          </span>
          {valueInput ?? (
            <span className="text-2xl font-bold tabular-nums">
              {value}
            </span>
          )}
        </div>
      )}
      {children}
      {hint && <p className="text-xs text-foreground/70">{hint}</p>}
    </div>
  );
}

function ServoStep({
  servo,
  currentKey,
  value,
  onChange,
}: SetupServoStepProps) {
  const { t } = useTranslation("calibration");
  const { t: tCommon } = useTranslation("common");
  const positionSliderLabelId = useId();
  const positions = SETUP_SERVO_POSITIONS.filter((p) => p.servo === servo);
  const currentIndex = positions.findIndex((p) => p.calKey === currentKey);
  const nudge = (delta: number) =>
    onChange(
      Math.min(SERVO_PULSE_MAX, Math.max(SERVO_PULSE_MIN, value + delta)),
    );

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        {positions.map((p, i) => (
          <span
            key={p.calKey}
            className={cn(
              "flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
              i === currentIndex && "border-primary bg-primary/10 text-primary",
              i < currentIndex && "text-foreground/70",
              i > currentIndex && "text-foreground/70",
            )}
          >
            {i < currentIndex && <IconCheck className="size-3" />}
            {t(`moduleCalibrationGrid.positions.${p.position}`)}
          </span>
        ))}
      </div>

      <StepHeading title={t(`setupWizard.positions.${currentKey}.title`)} />

      <div className="rounded-lg bg-foreground/6 p-3">
        <p className="text-xs font-medium text-foreground/70">
          {t("setupWizard.aboutPart", { servo: t(`servos.${servo}.label`) })}
        </p>
        <p className="mt-0.5 text-xs text-foreground/70">
          {t(`setupWizard.servos.${servo}`)}
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium text-foreground/70">
          {t("setupWizard.howToSet")}
        </p>
        <p>
          {t(
            `setupWizard.positions.${currentKey}.body`,
            PUSHER_SUGGESTED_OFFSET_PERCENT,
          )}
        </p>
      </div>

      <ControlPanel
        label={t("setupWizard.positionLabel")}
        value={t("setupWizard.percent", { value: pulseToPercent(value) })}
        valueInput={
          <SliderNumberInput
            ariaLabelledBy={positionSliderLabelId}
            value={pulseToPercent(value)}
            min={0}
            max={100}
            unit={tCommon("units.percent")}
            onCommit={(percent) => onChange(percentToPulse(percent))}
          />
        }
      >
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("setupWizard.nudgeDown")}
            onClick={() => nudge(-1)}
          >
            <IconMinus />
          </Button>
          <span id={positionSliderLabelId} className="sr-only">
            {t("setupWizard.positionLabel")}
          </span>
          <Slider
            aria-labelledby={positionSliderLabelId}
            min={SERVO_PULSE_MIN}
            max={SERVO_PULSE_MAX}
            step={1}
            value={value}
            onValueChange={onChange}
          />
          <Button
            variant="outline"
            size="icon"
            aria-label={t("setupWizard.nudgeUp")}
            onClick={() => nudge(1)}
          >
            <IconPlus />
          </Button>
        </div>
      </ControlPanel>
    </>
  );
}
