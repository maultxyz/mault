import type { ServoName } from "@magic-vault/shared";
import type { ReactNode, RefObject } from "react";
import type {
  BinHeight,
  BinRoute,
  FeederCalibration,
  ModuleConfig,
  ServoCalibration,
  ChannelLayout,
  ScanRegion,
  FeederTestFormValues,
  CardContour,
  MatchedScanDiagnostics,
  PlayingCard,
  PrintingScoreResult,
  ScanOcrMode,
  SystemBenchmarkReport,
  SystemBenchmarkStageKey,
  UnmatchedScanDiagnostics,
} from "@magic-vault/shared";
import type { useCalibrationPage } from "@/features/calibration/api/use-calibration-page";
import type { PrintingScoreFormValues } from "@/schemas/printing-score.schema";

export type SystemBenchmarkStep = SystemBenchmarkStageKey | "server";

export interface BrowserSystemBenchmarkOptions {
  onStep: (step: SystemBenchmarkStep) => void;
}

export interface SystemBenchmarkResultsProps {
  report: SystemBenchmarkReport;
}

export type CalibrationSection =
  | "connection"
  | "layout"
  | "calibration"
  | "scanRegion"
  | "test";

export interface ModuleConfigsContextValue {
  configs: ModuleConfig[];
  saveConfig: (
    moduleNumber: number,
    calibration: ServoCalibration,
  ) => Promise<void>;
  moveServo: (module: number, servo: ServoName, value: number) => void;
}

export interface BinRoutesContextValue {
  routes: BinRoute[];
  isDirty: boolean;
  isSaving: boolean;
  save: (route: BinRoute) => void;
  swap: (route: BinRoute, displaced: BinRoute) => void;
  resetToDefaults: () => void;
  commit: () => Promise<void>;
  discard: () => void;
}

export interface BinSizeSelectProps {
  binNumber: number;
  height: number | undefined;
  onChange: (binNumber: number, height: number) => void;
  className?: string;
}

export interface CustomBinHeightInputProps {
  binNumber: number;
  height: number | undefined;
  onChange: (binNumber: number, height: number) => void;
}

export interface BinHeightsContextValue {
  heights: BinHeight[];
  savedHeights: BinHeight[];
  isDirty: boolean;
  isSaving: boolean;
  setHeight: (binNumber: number, height: number) => void;
  commit: () => Promise<void>;
  discard: () => void;
}

export interface ModuleCountConfigContextValue {
  current: number;
  displayCount: number;
  options: number[];
  isDirty: boolean;
  isSaving: boolean;
  isReducing: boolean;
  stage: (count: number) => void;
  commit: () => Promise<void>;
  discard: () => void;
}

export interface DetectModuleCountState {
  isSupported: boolean;
  isDetecting: boolean;
  canDetect: boolean;
  detect: () => Promise<void>;
}

export interface ServoConfig {
  name: ServoName;
  labelKey: string;
  positions: string[];
}

export type SliderKey = `${number}:${ServoName}`;

export type ActivePositions = Record<string, string | null>;

export type ModuleDelayField =
  | "paddleOpenDelay"
  | "pusherHoldDuration"
  | "paddleCloseDelay";

export type { ServoName };

export interface SetupServoPosition {
  servo: ServoName;
  position: "closed" | "open" | "neutral" | "left" | "right";
  calKey:
    | "bottomClosed"
    | "bottomOpen"
    | "paddleClosed"
    | "paddleOpen"
    | "pusherNeutral"
    | "pusherLeft"
    | "pusherRight";
  restKey: "bottomClosed" | "paddleClosed" | "pusherNeutral";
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

export interface SetupIrReading {
  modules: boolean[];
  hopper: boolean;
}

export interface SetupIrSeen {
  modules: Set<number>;
  hopper: boolean;
}

export interface ReadIrResponse {
  ir?: unknown;
  hopper?: unknown;
}

export interface SetupIrSensorRowProps {
  label: string;
  hint: string;
  present: boolean;
  seen: boolean;
}

export interface SetupIrSensor extends SetupIrSensorRowProps {
  key: string;
}

export interface SetupStepHeadingProps {
  title: string;
  body?: string;
}

export interface SetupControlPanelProps {
  label?: string;
  value?: string;
  hint?: string;
  children: ReactNode;
}

export interface SetupServoStepProps {
  servo: ServoName;
  currentKey: SetupServoPosition["calKey"];
  value: number;
  onChange: (value: number) => void;
}

export type SetupTestState = "idle" | "running" | "passed" | "failed";

export interface OfflineCalibrationContextValue {
  isOffline: boolean;
  canGoOffline: boolean;
  accept: () => void;
  stop: () => void;
}

export interface OfflineCalibrationWarningDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccept: () => void;
}

export interface SetupWizardContextValue {
  isOpen: boolean;
  isOffline: boolean;
  open: () => void;
  close: () => void;
  forceSetup: () => Promise<void>;
}

export type DeviceToggleKey = "autoConnect" | "testOnConnect" | "pipelinedFeed";

export type DeviceToggles = Record<DeviceToggleKey, boolean>;

export interface DeviceTogglesDraft {
  values: DeviceToggles;
  isLoaded: boolean;
  isDirty: boolean;
  isSaving: boolean;
  set: (key: DeviceToggleKey, value: boolean) => void;
  commit: () => Promise<void>;
  discard: () => void;
}

export interface DeviceTogglePanelProps {
  values: DeviceToggles;
  isLoaded: boolean;
  onChange: (key: DeviceToggleKey, value: boolean) => void;
}

export interface FeederSpeedAnchor {
  center: number;
  speed: number;
  reverseSpeed: number;
}

export interface SetupFeederSpeedAnchor {
  center: number;
  speed: number;
}

export interface FeederCalibrationPanelProps {
  speedValue: number;
  durationValue: number;
  pulseDurationValue: number;
  pauseDurationValue: number;
  settleDurationValue: number;
  reverseSpeedValue: number;
  reverseDurationValue: number;
  feedRetryCountValue: number;
  stopPulse: number | null;
  canEditTimings: boolean;
  canCalibrate: boolean;
  onSpeedChange: (value: number) => void;
  onStopPulseChange: (value: number) => void;
  onResetStopPulse: () => void;
  onReverseSpeedChange: (value: number) => void;
  onFieldChange: (field: FeederTimingField, value: number) => void;
  fullWidth?: boolean;
}

export interface UseFeederTestOptions {
  moduleCount: number;
  feedRetryCount: number;
  applyDraftsToDevice: () => Promise<void>;
}

export interface FeederTestControls {
  isRunning: boolean;
  isStopping: boolean;
  cardsSent: number;
  cardsToSend: number | null;
  canStart: boolean;
  start: (values: FeederTestFormValues) => Promise<void>;
  stop: () => void;
}

export interface FeederTestPanelProps {
  feederTest: FeederTestControls;
  isBlockedByRoutingTest: boolean;
}

export interface StoredCalibration {
  channelOffset: number;
  dirty: boolean;
  modules: ModuleConfig[];
  feeder: FeederCalibration;
}

export type StoredCalibrationRead =
  | { status: "unsupported" }
  | { status: "empty" }
  | { status: "stored"; calibration: StoredCalibration };

export type CalibrationSource = "app" | "device";

export interface CalibrationDifference {
  moduleNumber: number | null;
  field: keyof ServoCalibration | keyof FeederCalibration;
  appValue: number;
  deviceValue: number;
}

export interface CalibrationConflict {
  deviceName: string;
  differences: CalibrationDifference[];
}

export interface DeviceCalibration {
  modules: ModuleConfig[];
  feeder: FeederCalibration;
}

export interface QueuedDeviceApply {
  changes: Partial<DeviceCalibration>;
  promise: Promise<void>;
}

export interface DeviceCalibrationSyncContextValue {
  applyToDevice: (changes: Partial<DeviceCalibration>) => Promise<void>;
}

export interface CalibrationConflictDialogProps {
  conflict: CalibrationConflict | null;
  onChoose: (source: CalibrationSource) => void;
}

export type { Device } from "@magic-vault/shared";

export interface CalibrationDebugParams {
  channelLayout: ChannelLayout;
  moduleCount: number;
  configs: ModuleConfig[];
  feederConfig: FeederCalibration;
  feederStopPulse: number | null;
  binRoutes: BinRoute[];
  firmwareVersion: string | null;
  board: string | null;
}

export type CalibrationPageState = ReturnType<typeof useCalibrationPage>;

export interface StaleDeviceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRunTest: () => void;
  onCalibrateFirst: () => void;
}

export interface CalibrationTourProps {
  section: CalibrationSection;
  setSection: (section: CalibrationSection) => void;
  className?: string;
}

export interface UseCameraFrameCanvasOptions {
  stream: MediaStream | null;
  phonePhotoUrl: string | null;
  flipCamera: boolean;
}

export interface FrameSize {
  width: number;
  height: number;
}

export interface FeederConfigContextValue {
  feederConfig: FeederCalibration;
  saveConfig: (calibration: FeederCalibration) => Promise<void>;
  previewSpeed: (value: number) => void;
}

export type RegionDragState =
  | {
      type: "move";
      startClientX: number;
      startClientY: number;
      startOffsetX: number;
      startOffsetY: number;
    }
  | {
      type: "resize";
      centerClientX: number;
      centerClientY: number;
      startDist: number;
      startCoverage: number;
    };

export interface RegionBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface BinRoutingControlsProps {
  activeBin: number | null;
  isReady: boolean;
  isSampleRunning: boolean;
  onTestBin: (bin: number) => void;
  onSampleRun: () => void;
}

export interface IrSensorPanelProps {
  modules: number[];
  irStates: boolean[] | null;
  hopperHasCards: boolean | null;
  isReady: boolean;
  isMonitoring: boolean;
  onRead: () => void;
  onToggleMonitor: () => void;
}

export interface ServoControlProps {
  module: number;
  servo: ServoConfig;
  sliderValue: number;
  activePosition: string | null | undefined;
  calibration: ServoCalibration | undefined;
  isLoading: boolean;
  canCalibrate: boolean;
  canTest: boolean;
  isTesting: boolean;
  showRaw: boolean;
  onControl: (module: number, servo: ServoName, position: string) => void;
  onSliderChange: (module: number, servo: ServoName, value: number) => void;
  onTest: (module: number, servo: ServoName) => void;
}

export interface ModuleDelayControlProps {
  module: number;
  field: ModuleDelayField;
  value: number;
  canEdit: boolean;
  onChange: (module: number, field: ModuleDelayField, value: number) => void;
}

export interface PushTestControlProps {
  module: number;
  isReady: boolean;
  isTesting: boolean;
  onTest: (module: number, direction: "left" | "right") => void;
}

export interface OfflineCalibrationBannerProps {
  isOffline: boolean;
  onStart: () => void;
  onStop: () => void;
}

export interface ModuleCalibrationGridProps {
  modules: number[];
  configs: ModuleConfig[];
  active: ActivePositions;
  sliderValues: Record<SliderKey, number>;
  moduleDelayValues: Record<number, Record<ModuleDelayField, number>>;
  pendingCalibration: Record<number, Partial<ServoCalibration>>;
  isLoading: boolean;
  canEditTimings: boolean;
  canTestServos: boolean;
  isReady: boolean;
  canCalibrate: boolean;
  onControl: (module: number, servo: ServoName, position: string) => void;
  onSliderChange: (module: number, servo: ServoName, value: number) => void;
  onModuleDelayChange: (
    module: number,
    field: ModuleDelayField,
    value: number,
  ) => void;
  testingServos: Record<SliderKey, boolean>;
  onTest: (module: number, servo: ServoName) => void;
  pushTestingModule: number | null;
  onPushTest: (module: number, direction: "left" | "right") => void;
}

export interface ScanRegionCalibrationPanelProps {
  cameraSettings: CameraSettingsDraft;
  scanRegion: ScanRegion;
  captureSettleDelayMs: number;
  captureStillCardTimeoutMs: number;
  matchesNeeded: number;
  checkBothOrientations: boolean;
  flipCamera: boolean;
  isLoading: boolean;
  onRegionChange: (region: ScanRegion) => void;
  onResetRegion: () => void;
  onCaptureSettleChange: (value: number) => void;
  onCaptureStillCardTimeoutChange: (value: number) => void;
  onMatchesNeededChange: (value: number) => void;
  onCheckBothOrientationsChange: (value: boolean) => void;
  onFlipCameraChange: (value: boolean) => void;
}

export interface CameraPrintingScoreProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  region: ScanRegion;
  checkBothOrientations: boolean;
  canCapture: boolean;
  showCameraControls: boolean;
  className?: string;
}

export interface ScorePrintingFrameInput {
  canvas: HTMLCanvasElement;
  region: ScanRegion;
  checkBothOrientations: boolean;
  collectionGuid: string;
  gameKey: string | undefined;
  ocrMode: ScanOcrMode;
  values: PrintingScoreFormValues;
}

export interface PrintingFrameScanCheck {
  card: Pick<PlayingCard, "id" | "name" | "set" | "collectorNumber"> | null;
  scannedImageUrl: string;
  cropContour: CardContour;
  cardDetected: boolean;
  frameWidth: number;
  frameHeight: number;
  lowConfidenceMatch: boolean;
  matched: MatchedScanDiagnostics | null;
  unmatched: UnmatchedScanDiagnostics | null;
}

export interface PrintingFrameScore {
  score: PrintingScoreResult;
  scanCheck: PrintingFrameScanCheck;
}

export type PendingConnectKind = "usb" | "bluetooth" | "cloud";

export interface FetchSavedCalibrationOptions {
  bypassCache?: boolean;
}

export interface CameraSettingsValues {
  cameraId: string;
  focusDistance: number | null;
}

export interface CameraSettingsDraft {
  cameraId: string;
  isCameraChanged: boolean;
  isDirty: boolean;
  isSaving: boolean;
  setCamera: (cameraId: string) => void;
  previewFocus: (value: number | null) => void;
  commit: () => Promise<void>;
  discard: () => Promise<void>;
}

export type FeederTimingField =
  | "duration"
  | "pulseDuration"
  | "pauseDuration"
  | "settleDuration"
  | "reverseDuration"
  | "feedRetryCount";

export interface CalibrationSorterSelectProps {
  isDisabled: boolean;
}

export interface SorterLedFormValues {
  ledBrightness: number;
}

export interface SorterLedDraft {
  isEnabled: boolean;
  canPreview: boolean;
  isPreviewFailing: boolean;
  ledBrightness: number;
  isDirty: boolean;
  isSaving: boolean;
  setLedBrightness: (value: number) => void;
  commit: () => Promise<void>;
  discard: () => void;
}

export interface SorterLedCalibrationSectionProps {
  draft: SorterLedDraft;
}

export interface RollerCleaningServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deviceGuid: string;
  deviceName: string;
}
