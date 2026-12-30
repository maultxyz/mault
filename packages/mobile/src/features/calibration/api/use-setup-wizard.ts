import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CHANNEL_OFFSET,
  DEFAULT_CALIBRATION,
  DEFAULT_CHANNEL_LAYOUT,
  DEFAULT_FEEDER_CALIBRATION,
  PUSH_TEST_RESPONSE_TIMEOUT_MS,
  parseSerialReply,
  recenterSpeedPulse,
  SERVO_PULSE_CENTER,
  SERVO_PULSE_MAX,
  SERVO_PULSE_MIN,
  type ServoCalibration,
  signedPercentToPulse,
  moduleSetConfigCommands,
} from "@magic-vault/shared";
import {
  feederConfigQueryOptions,
  moduleConfigsQueryOptions,
  saveDevice,
  saveFeederConfig,
  saveModuleConfig,
} from "@/features/calibration/api/calibration-configs";
import { useDetectModuleCount } from "@/features/calibration/api/use-detect-module-count";
import { useLayoutDraft } from "@/features/calibration/api/use-layout-draft";
import { useSorter } from "@/features/sorter/api/use-sorter";
import {
  CALIBRATION_PREVIEW_DEBOUNCE_MS,
  emptySetupIrSeen,
  FEEDER_PREVIEW_STOP_MS,
  SETUP_IR_POLL_MS,
  SETUP_IR_RESPONSE_TIMEOUT_MS,
  SETUP_SERVO_POSITIONS,
} from "@/lib/constants/calibration";
import type {
  ModuleDelayField,
  ServoName,
  SetupFeederSpeedAnchor,
  SetupIrReading,
  SetupIrSeen,
  SetupTestState,
  SetupWizardState,
  SetupWizardStep,
} from "@/lib/interfaces/calibration";

function buildSteps(moduleCount: number): SetupWizardStep[] {
  const steps: SetupWizardStep[] = [{ kind: "intro" }, { kind: "moduleCount" }];
  for (let module = 1; module <= moduleCount; module++) {
    for (const position of SETUP_SERVO_POSITIONS) steps.push({ kind: "servo", module, position });
    steps.push({ kind: "moduleDelays", module });
  }
  steps.push({ kind: "irSensors" }, { kind: "feederStop" }, { kind: "feeder" }, { kind: "test" });
  return steps;
}

export function useSetupWizard(onPushTestFailed: (detail: string | null) => void): SetupWizardState {
  const sorter = useSorter();
  const queryClient = useQueryClient();
  const device = sorter.device;
  const deviceGuid = device?.guid ?? null;
  const layout = useLayoutDraft();
  const detection = useDetectModuleCount(layout.moduleOptions, layout.setModuleCount);
  const modulesQuery = useQuery(moduleConfigsQueryOptions(deviceGuid));
  const feederQuery = useQuery(feederConfigQueryOptions(deviceGuid));
  const configs = useMemo(() => modulesQuery.data ?? [], [modulesQuery.data]);
  const feederConfig = feederQuery.data ?? DEFAULT_FEEDER_CALIBRATION;
  const savedStopPulse = device?.feederStopPulse ?? SERVO_PULSE_CENTER;

  const [stepIndex, setStepIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<number, ServoCalibration>>({});
  const [feederSpeedDraft, setFeederSpeedDraft] = useState<number | null>(null);
  const [feederStopDraft, setFeederStopDraft] = useState<number | null>(null);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [advanceFailed, setAdvanceFailed] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [finishFailed, setFinishFailed] = useState(false);
  const [testState, setTestState] = useState<SetupTestState>("idle");
  const [irReading, setIrReading] = useState<SetupIrReading | null>(null);
  const [irSeen, setIrSeen] = useState<SetupIrSeen>(emptySetupIrSeen);
  const [pushTestingModule, setPushTestingModule] = useState<number | null>(null);
  const servoDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feederDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feederStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feederSpeedAnchorRef = useRef<SetupFeederSpeedAnchor | null>(null);

  const feederSpeed = feederSpeedDraft ?? feederConfig.speed;
  const feederStopPulse = feederStopDraft ?? savedStopPulse;
  const steps = useMemo(() => buildSteps(layout.moduleCount), [layout.moduleCount]);
  const step = steps[Math.min(stepIndex, steps.length - 1)];

  const calibrationFor = useCallback(
    (module: number): ServoCalibration =>
      drafts[module] ?? configs.find((c) => c.moduleNumber === module)?.calibration ?? DEFAULT_CALIBRATION,
    [drafts, configs],
  );

  const latest = useRef({ sorter, step, calibrationFor });
  latest.current = { sorter, step, calibrationFor };

  const moveServo = useCallback((module: number, servo: ServoName, value: number) => {
    latest.current.sorter.sendCommand({ servo, module, value });
  }, []);

  const previewFeeder = useCallback((value: number) => {
    const s = latest.current.sorter;
    if (feederDebounceRef.current) clearTimeout(feederDebounceRef.current);
    feederDebounceRef.current = setTimeout(() => {
      s.sendCommand({ feederValue: value });
      if (feederStopRef.current) clearTimeout(feederStopRef.current);
      feederStopRef.current = setTimeout(() => s.sendCommand({ feederStop: true }), FEEDER_PREVIEW_STOP_MS);
    }, CALIBRATION_PREVIEW_DEBOUNCE_MS);
  }, []);

  const stopFeeder = useCallback(() => {
    if (feederDebounceRef.current) clearTimeout(feederDebounceRef.current);
    if (feederStopRef.current) clearTimeout(feederStopRef.current);
    latest.current.sorter.sendCommand({ feederStop: true });
  }, []);

  useEffect(() => {
    const s = latest.current.sorter;
    const layoutKey = s.device?.channelLayout ?? DEFAULT_CHANNEL_LAYOUT;
    void s.sendRequest({ setChannelOffset: CHANNEL_OFFSET[layoutKey] });
    return () => {
      if (servoDebounceRef.current) clearTimeout(servoDebounceRef.current);
      if (feederDebounceRef.current) clearTimeout(feederDebounceRef.current);
      if (feederStopRef.current) clearTimeout(feederStopRef.current);
    };
  }, []);

  useEffect(() => {
    const current = latest.current;
    if (current.step.kind !== "servo") return;
    const { module, position } = current.step;
    moveServo(module, position.servo, current.calibrationFor(module)[position.calKey]);
  }, [stepIndex, moveServo]);

  useEffect(() => {
    if (step.kind !== "irSensors") return;
    let cancelled = false;
    let busy = false;
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const { line } = await latest.current.sorter.sendRequest({ readIR: true }, SETUP_IR_RESPONSE_TIMEOUT_MS);
        const parsed = parseSerialReply(line);
        if (cancelled || !parsed || !Array.isArray(parsed.ir)) return;
        const reading: SetupIrReading = {
          modules: (parsed.ir as unknown[]).map(Boolean),
          hopper: parsed.hopper === true,
        };
        setIrReading(reading);
        setIrSeen((prev) => {
          const modules = new Set(prev.modules);
          reading.modules.forEach((present, i) => {
            if (present) modules.add(i + 1);
          });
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
  }, [step.kind]);

  const setServoValue = useCallback(
    (value: number) => {
      if (step.kind !== "servo") return;
      const { module, position } = step;
      const clamped = Math.min(SERVO_PULSE_MAX, Math.max(SERVO_PULSE_MIN, Math.round(value)));
      setDrafts((prev) => ({ ...prev, [module]: { ...calibrationFor(module), [position.calKey]: clamped } }));
      if (servoDebounceRef.current) clearTimeout(servoDebounceRef.current);
      servoDebounceRef.current = setTimeout(
        () => moveServo(module, position.servo, clamped),
        CALIBRATION_PREVIEW_DEBOUNCE_MS,
      );
    },
    [step, calibrationFor, moveServo],
  );

  const setDelay = useCallback(
    (module: number, field: ModuleDelayField, value: number) => {
      setDrafts((prev) => ({ ...prev, [module]: { ...calibrationFor(module), [field]: value } }));
    },
    [calibrationFor],
  );

  const pushTest = useCallback(
    async (module: number, direction: "left" | "right") => {
      const s = latest.current.sorter;
      setPushTestingModule(module);
      try {
        const cal = calibrationFor(module);
        for (const command of moduleSetConfigCommands(module, cal, s.firmwareVersion)) {
          await s.sendRequest(command);
        }
        if (!(await s.sendNeutral())) return;
        const { line } = await s.sendRequest(
          {
            pushTest: {
              module,
              direction,
              paddleOpenDelay: cal.paddleOpenDelay,
              pusherHoldDuration: cal.pusherHoldDuration,
              paddleCloseDelay: cal.paddleCloseDelay,
            },
          },
          PUSH_TEST_RESPONSE_TIMEOUT_MS,
        );
        const reply = parseSerialReply(line);
        if (!reply) onPushTestFailed(null);
        else if (typeof reply.error === "string") onPushTestFailed(reply.error);
      } finally {
        setPushTestingModule(null);
      }
    },
    [calibrationFor, onPushTestFailed],
  );

  const setFeederStopPulse = useCallback(
    (pulse: number) => {
      const clamped = Math.min(SERVO_PULSE_MAX, Math.max(SERVO_PULSE_MIN, Math.round(pulse)));
      const anchor = feederSpeedAnchorRef.current ?? { center: feederStopPulse, speed: feederSpeed };
      feederSpeedAnchorRef.current = anchor;
      setFeederSpeedDraft(recenterSpeedPulse(anchor.speed, anchor.center, clamped));
      setFeederStopDraft(clamped);
      previewFeeder(clamped);
    },
    [feederSpeed, feederStopPulse, previewFeeder],
  );

  const setFeederSpeedPercent = useCallback(
    (signedPercent: number) => {
      const pulse = signedPercentToPulse(signedPercent, feederStopPulse);
      feederSpeedAnchorRef.current = null;
      setFeederSpeedDraft(pulse);
      previewFeeder(pulse);
    },
    [feederStopPulse, previewFeeder],
  );

  const saveModule = useCallback(
    async (module: number) => {
      if (!deviceGuid) return;
      const cal = calibrationFor(module);
      const saved = await saveModuleConfig(deviceGuid, module, cal);
      queryClient.setQueryData(moduleConfigsQueryOptions(deviceGuid).queryKey, saved);
      await latest.current.sorter.sendRequest({ setConfig: { module, ...cal } });
    },
    [calibrationFor, deviceGuid, queryClient],
  );

  const leaveStep = useCallback(async () => {
    const s = latest.current.sorter;
    if (step.kind === "moduleCount" && layout.isDirty) await layout.save();
    if (step.kind === "servo") {
      const nextStep = steps[stepIndex + 1];
      const { module, position } = step;
      const servoDone =
        nextStep?.kind !== "servo" || nextStep.module !== module || nextStep.position.servo !== position.servo;
      if (servoDone) moveServo(module, position.servo, calibrationFor(module)[position.restKey]);
    }
    if (step.kind === "moduleDelays") await saveModule(step.module);
    if (step.kind === "feederStop") {
      stopFeeder();
      if (deviceGuid && feederStopPulse !== (device?.feederStopPulse ?? SERVO_PULSE_CENTER)) {
        const saved = await saveDevice(deviceGuid, { feederStopPulse });
        s.updateDevice(saved);
        void queryClient.invalidateQueries({ queryKey: ["devices"] });
      }
      setFeederStopDraft(null);
    }
    if (step.kind === "feeder") {
      stopFeeder();
      if (deviceGuid) {
        const nextFeeder = { ...feederConfig, speed: feederSpeed };
        const saved = await saveFeederConfig(deviceGuid, nextFeeder);
        queryClient.setQueryData(feederConfigQueryOptions(deviceGuid).queryKey, saved);
        await s.sendRequest({ setFeederConfig: saved });
      }
      setFeederSpeedDraft(null);
      feederSpeedAnchorRef.current = null;
    }
  }, [
    step,
    steps,
    stepIndex,
    layout,
    moveServo,
    calibrationFor,
    saveModule,
    stopFeeder,
    deviceGuid,
    feederStopPulse,
    device?.feederStopPulse,
    queryClient,
    feederConfig,
    feederSpeed,
  ]);

  const next = useCallback(async () => {
    setIsAdvancing(true);
    setAdvanceFailed(false);
    try {
      await leaveStep();
      setStepIndex((i) => Math.min(i + 1, steps.length - 1));
    } catch {
      setAdvanceFailed(true);
    } finally {
      setIsAdvancing(false);
    }
  }, [leaveStep, steps.length]);

  const back = useCallback(() => {
    setAdvanceFailed(false);
    setStepIndex((i) => Math.max(i - 1, 0));
  }, []);

  const runTest = useCallback(async () => {
    const s = latest.current.sorter;
    setTestState("running");
    await s.applySavedCalibration();
    setTestState((await s.runSelfTest()) ? "passed" : "failed");
  }, []);

  const finish = useCallback(async () => {
    setIsFinishing(true);
    setFinishFailed(false);
    try {
      const completed = await latest.current.sorter.markSetupComplete();
      setFinishFailed(!completed);
      return completed;
    } finally {
      setIsFinishing(false);
    }
  }, []);

  const skip = useCallback(async () => {
    stopFeeder();
    const s = latest.current.sorter;
    const completed = await finish();
    if (completed && !s.isReady) void s.runSelfTest();
    return completed;
  }, [finish, stopFeeder]);

  return {
    steps,
    step,
    stepIndex,
    isLast: stepIndex === steps.length - 1,
    isAdvancing,
    advanceFailed,
    layout,
    detection,
    calibrationFor,
    feederStopPulse,
    feederSpeed,
    irReading,
    irSeen,
    pushTestingModule,
    testState,
    isFinishing,
    finishFailed,
    setServoValue,
    setDelay,
    pushTest,
    setFeederStopPulse,
    setFeederSpeedPercent,
    runTest,
    next,
    back,
    finish,
    skip,
  };
}
