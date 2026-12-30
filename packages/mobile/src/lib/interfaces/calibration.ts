import type { ServoName } from "@magic-vault/shared";
import type {
  BinDirection,
  BinHeight,
  BinRoute,
  FeederCalibration,
  ModuleConfig,
  ScanRegion,
  ServoCalibration,
  Device,
  FeederTestFormValues,
  FeederTestResult,
  SystemBenchmarkReport,
  SystemBenchmarkStageKey,
} from "@magic-vault/shared";
import type { ReactNode } from "react";
import type { IconName } from "@/lib/interfaces/ui";
import type { useSystemBenchmark } from "@/features/calibration/api/use-system-benchmark";

export type { ServoName };

export type SliderKey = `${number}:${ServoName}`;

export type ActivePositions = Partial<Record<SliderKey, string | null>>;

export type ModuleDelayField = "paddleOpenDelay" | "pusherHoldDuration" | "paddleCloseDelay" | "cardSettleDelay";

export interface ServoConfig {
  name: ServoName;
  positions: string[];
}

export interface SetupServoPosition {
  servo: ServoName;
  position: string;
  calKey: keyof ServoCalibration;
  restKey: keyof ServoCalibration;
}

export type SetupWizardStep =
  | { kind: "intro" }
  | { kind: "moduleCount" }
  | { kind: "servo"; module: number; position: SetupServoPosition }
  | { kind: "moduleDelays"; module: number }
  | { kind: "irSensors" }
  | { kind: "feederStop" }
  | { kind: "feeder" }
  | { kind: "test" };

export type SetupIntroPart = "feeder" | "module" | ServoName;

export interface SetupIntroPartConfig {
  key: SetupIntroPart;
  icon: IconName;
}

export interface SetupIrReading {
  modules: boolean[];
  hopper: boolean;
}

export interface SetupIrSeen {
  modules: Set<number>;
  hopper: boolean;
}

export interface SetupIrSensor {
  key: string;
  label: string;
  hint: string;
  present: boolean;
  seen: boolean;
}

export type SetupTestState = "idle" | "running" | "passed" | "failed";

export interface SetupFeederSpeedAnchor {
  center: number;
  speed: number;
}

export interface SetupWizardState {
  steps: SetupWizardStep[];
  step: SetupWizardStep;
  stepIndex: number;
  isLast: boolean;
  isAdvancing: boolean;
  advanceFailed: boolean;
  layout: LayoutDraft;
  detection: DetectModuleCountState;
  calibrationFor: (module: number) => ServoCalibration;
  feederStopPulse: number;
  feederSpeed: number;
  irReading: SetupIrReading | null;
  irSeen: SetupIrSeen;
  pushTestingModule: number | null;
  testState: SetupTestState;
  isFinishing: boolean;
  finishFailed: boolean;
  setServoValue: (value: number) => void;
  setDelay: (module: number, field: ModuleDelayField, value: number) => void;
  pushTest: (module: number, direction: "left" | "right") => Promise<void>;
  setFeederStopPulse: (pulse: number) => void;
  setFeederSpeedPercent: (signedPercent: number) => void;
  runTest: () => Promise<void>;
  next: () => Promise<void>;
  back: () => void;
  finish: () => Promise<boolean>;
  skip: () => Promise<boolean>;
}

export interface SetupServoStepProps {
  wizard: SetupWizardState;
  module: number;
  position: SetupServoPosition;
}

export interface SetupWizardStepProps {
  wizard: SetupWizardState;
}

export interface SetupModuleStepProps {
  wizard: SetupWizardState;
  module: number;
}

export interface SetupStepHeadingProps {
  title: string;
  body?: string;
}

export interface CalibrationState {
  modules: number[];
  configs: ModuleConfig[];
  isLoading: boolean;
  canCalibrate: boolean;
  isOffline: boolean;
  isReady: boolean;
  active: ActivePositions;
  sliderValues: Partial<Record<SliderKey, number>>;
  pendingCalibration: Record<number, Partial<ServoCalibration>>;
  moduleDelayValues: Record<number, Record<ModuleDelayField, number>>;
  testingServos: Partial<Record<SliderKey, boolean>>;
  pushTestingModule: number | null;
  isTesting: boolean;
  isUnconfigured: boolean;
  feederValues: FeederCalibration;
  feederStopPulse: number | null;
  isDirty: boolean;
  isSaving: boolean;
  saveError: boolean;
  handleControl: (module: number, servo: ServoName, position: string) => void;
  handleSliderChange: (module: number, servo: ServoName, value: number) => void;
  handleServoTest: (module: number, servo: ServoName) => void;
  handlePushTest: (module: number, direction: "left" | "right") => Promise<void>;
  handleModuleDelayChange: (module: number, field: ModuleDelayField, value: number) => void;
  handleFeederChange: (field: keyof FeederCalibration, value: number) => void;
  handleFeederStopPulseChange: (value: number) => void;
  handleResetFeederStopPulse: () => void;
  handleTest: () => Promise<void>;
  handleFeed: () => Promise<void>;
  handleDropCard: () => void;
  applyDraftsToDevice: () => Promise<void>;
  handleResetServosToDefaults: () => void;
  save: () => Promise<void>;
  discard: () => void;
}

export interface CalibrationTarget {
  device: Device | null;
  isOffline: boolean;
  startOffline: (deviceGuid: string) => void;
  stopOffline: () => void;
  updateDevice: (device: Device) => void;
}

export interface CalibrationTargetProviderProps {
  children: ReactNode;
}

export type CalibrationHistoryKind = "modules" | "feeder";

export interface CalibrationHistoryDetail {
  label: string;
  value: string;
}

export interface CalibrationHistoryCard {
  guid: string;
  title: string;
  createdAt: string;
  details: CalibrationHistoryDetail[];
}

export interface SavedCalibrationSectionProps {
  device: Device;
}

export interface FeederSpeedAnchor {
  center: number;
  speed: number;
  reverseSpeed: number;
}

export interface ServoControlProps {
  module: number;
  servo: ServoConfig;
  sliderValue: number;
  activePosition: string | null | undefined;
  calibration: ServoCalibration | undefined;
  canCalibrate: boolean;
  canTest: boolean;
  isTesting: boolean;
  showRaw: boolean;
  onControl: (module: number, servo: ServoName, position: string) => void;
  onSliderChange: (module: number, servo: ServoName, value: number) => void;
  onTest: (module: number, servo: ServoName) => void;
}

export interface ModuleCardProps {
  module: number;
  state: CalibrationState;
  firmwareVersion: string | null;
}

export interface UseFeederTestOptions {
  moduleCount: number;
  feedRetryCount: number;
}

export interface FeederTestControls {
  isRunning: boolean;
  isStopping: boolean;
  cardsSent: number;
  cardsToSend: number | null;
  lastResult: FeederTestResult | null;
  canStart: boolean;
  start: (values: FeederTestFormValues) => Promise<void>;
  stop: () => void;
}

export interface FeederTestPanelProps {
  feederTest: FeederTestControls;
  isBlockedByRoutingTest: boolean;
}

export interface FeederPanelProps {
  state: CalibrationState;
  firmwareVersion: string | null;
}

export type { DevicePatch } from "@magic-vault/shared";

export type DeviceToggleKey = "autoConnect" | "testOnConnect" | "pipelinedFeed" | "overlappingRoutes";

export interface CalibrationSectionLink {
  path: "/calibrate/servos" | "/calibrate/layout" | "/calibrate/scan-region" | "/calibrate/connection" | "/calibrate/test";
  titleKey: string;
  descriptionKey: string;
  icon: IconName;
}

export interface BinSlotProps {
  label: string;
  binNumber: number | undefined;
  binCount: number;
  height: number | undefined;
  onBinChange: (binNumber: number) => void;
  onHeightChange: (binNumber: number, height: number) => void;
  onHeightValidityChange: (binNumber: number, isValid: boolean) => void;
}

export interface BinSizePickerProps {
  binNumber: number;
  height: number | undefined;
  onChange: (binNumber: number, height: number) => void;
  onValidityChange: (binNumber: number, isValid: boolean) => void;
}

export interface LatestValueSender<T> {
  schedule: (value: T) => void;
  sendNow: (value: T) => Promise<void>;
}

export interface ScanRegionDragSurfaceProps {
  region: ScanRegion;
  onChange: (region: ScanRegion) => void;
  aspectRatio: number;
  children: ReactNode;
}

export interface ScanRegionEditorProps {
  region: ScanRegion;
  onChange: (region: ScanRegion) => void;
  isDetectionPaused?: boolean;
}

export type DetectModuleCountOutcome =
  | { kind: "found"; count: number }
  | { kind: "noneFound" }
  | { kind: "failed" };

export interface DetectModuleCountState {
  isSupported: boolean;
  isDetecting: boolean;
  canDetect: boolean;
  outcome: DetectModuleCountOutcome | null;
  detect: () => Promise<void>;
}

export interface LayoutDraft {
  moduleCount: number;
  savedModuleCount: number;
  moduleOptions: number[];
  routes: BinRoute[];
  heights: BinHeight[];
  isDirty: boolean;
  isReducing: boolean;
  isSaving: boolean;
  saveError: boolean;
  setModuleCount: (count: number) => void;
  assignSlot: (module: number, direction: BinDirection, binNumber: number) => void;
  setBottomModule: (binNumber: number, module: number) => void;
  setHeight: (binNumber: number, height: number) => void;
  resetRoutes: () => void;
  save: () => Promise<void>;
  discard: () => void;
}

export interface ScanSettingsDraft {
  region: ScanRegion;
  captureSettleDelayMs: number;
  captureStillCardTimeoutMs: number;
  matchesNeeded: number;
  checkBothOrientations: boolean;
  ledBrightness: number;
  isDirty: boolean;
  isSaving: boolean;
  saveError: boolean;
  setRegion: (region: ScanRegion) => void;
  resetRegion: () => void;
  setCaptureSettleDelayMs: (value: number) => void;
  setCaptureStillCardTimeoutMs: (value: number) => void;
  setMatchesNeeded: (value: number) => void;
  setCheckBothOrientations: (value: boolean) => void;
  setLedBrightness: (value: number) => void;
  save: () => Promise<void>;
  discard: () => void;
}

export type DeviceToggles = Record<DeviceToggleKey, boolean>;

export interface DeviceTogglesDraft {
  values: DeviceToggles;
  isDirty: boolean;
  isSaving: boolean;
  saveError: boolean;
  set: (key: DeviceToggleKey, value: boolean) => void;
  save: () => Promise<void>;
  discard: () => void;
}

export type CalibrationEmergencyStopDetail = "stopped" | "unconfirmed" | "resetFailed";

export interface TestControls {
  modules: number[];
  binCount: number;
  isReady: boolean;
  irStates: boolean[] | null;
  hopperHasCards: boolean | null;
  irMonitoring: boolean;
  activeBin: number | null;
  isSampleRunning: boolean;
  routeError: string | null;
  irError: string | null;
  canEmergencyStop: boolean;
  emergencyStopDetail: CalibrationEmergencyStopDetail | null;
  isResettingEmergencyStop: boolean;
  emergencyStop: () => Promise<void>;
  resetAfterEmergencyStop: () => Promise<void>;
  readIr: () => Promise<void>;
  toggleIrMonitor: () => void;
  testBin: (bin: number) => Promise<void>;
  sampleRun: () => Promise<void>;
  resetToNeutral: () => Promise<void>;
  feederTest: FeederTestControls;
}

export interface IrReading {
  ir?: unknown;
  hopper?: unknown;
}

export type SystemBenchmarkStep = SystemBenchmarkStageKey | "server";

export interface DeviceSystemBenchmarkOptions {
  onStep: (step: SystemBenchmarkStep) => void;
}

export interface SystemBenchmarkResultsProps {
  report: SystemBenchmarkReport;
}

export interface SystemBenchmarkSectionProps {
  benchmark: ReturnType<typeof useSystemBenchmark>;
}
