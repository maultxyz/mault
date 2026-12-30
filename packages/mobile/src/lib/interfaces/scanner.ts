import type { BinFillLevel, ScanSessionRecap, WrappedSlide, WrappedStorySlide } from "@magic-vault/shared";
import type { ReactNode, RefObject } from "react";
import type { CameraDevice, CameraFrameOutput, CameraOutput, CameraPhotoOutput } from "react-native-vision-camera";
import type {
  PixelSprite,
  ScanDestination,
  UnmatchedRetryProgress,
  StorageLocation,
  BinConfig,
  BinSet,
  CardCondition,
  CardmarketCondition,
  CardContour,
  CornerDetection,
  PersistedScanSettings,
  CardSearchResult,
  CardSearchScope,
  CardTextSearchResult,
  MatchedScanDetails,
  OrderSortProgress,
  ParsedShareLinkUrl,
  OrderPickLinkTarget,
  StorageLabelTarget,
  PlayingCard,
  PlayingCardWithDistance,
  RgbaImage,
  ScanAttemptResult,
  ScanOcrMode,
  Collection,
  Game,
  ScanPileCard,
  ScanPileFilingResult,
  ScanPileScope,
  ScanRegion,
  ScannedCard,
  ScannerControlCommand,
  ScannerControlCommandProblem,
  ScanRemovalEntry,
  ScanSaveState,
  ScanSessionSummary,
  ScanTiming,
  PrintingScoreResult,
  SerialCommand,
  SerialEventReport,
  UnmatchedCard,
  UnmatchedScanDetails,
} from "@magic-vault/shared";
import type { Image } from "react-native-nitro-image";
import type { SharedValue } from "react-native-reanimated";
import type { IconName } from "@/lib/interfaces/ui";

export interface CapturedFrame {
  image: Image;
  pixels: RgbaImage;
  scale: number;
  detection?: CornerDetection;
}

export type Orientation = "upright" | "rotated";

export interface MatchScope {
  collectionGuid: string | null;
  pileScope?: ScanPileScope;
  preferredSetCodes?: string[];
  preferredFoilType?: string | null;
  matchGameKeys?: string[];
}

export interface OrientedPick {
  pixels: RgbaImage;
  orientation: Orientation;
  embedding: number[];
  result: CardSearchResult;
  textResult?: CardTextSearchResult | null;
  alternate: OrientedPick | null;
}

export interface ScanAttempt extends ScanAttemptResult {
  contour: CardContour | null;
  pixels: RgbaImage | null;
  encodingCapturedImageUrl?: Promise<string | null> | null;
  fullResolutionPixels?: RgbaImage | null;
}

export interface IdentifyOptions {
  scope: MatchScope;
  matchesNeeded: number;
  checkBothOrientations: boolean;
  preferredOrientation?: Orientation | null;
  ocrMode: ScanOcrMode;
  gameKey: string | null;
  minSharpness?: number;
  savesFullResolutionPhoto?: boolean;
  timing?: ScanTiming;
  onImageMatchBeforeText?: (provisional: IdentifyOutcome) => Promise<void>;
  routesEarlyBeforeEveryScanText?: boolean;
}

export interface EarlyRoutedScan {
  scanId: string;
  scannedAt: number;
  bin: BinConfig;
  routing: Promise<boolean>;
}

export interface IdentifyOutcome {
  card: PlayingCardWithDistance | null;
  alternativeMatches: PlayingCardWithDistance[];
  capturedImageUrl: string | null;
  matchedOrientation: Orientation | null;
  matched: MatchedScanDetails | null;
  noMatch: UnmatchedScanDetails | null;
}

export type ScannerPhase =
  | "idle"
  | "loading-models"
  | "ready"
  | "feeding"
  | "capturing"
  | "identifying"
  | "routing"
  | "paused"
  | "error";

export type SorterCommandPhase = Extract<ScannerPhase, "feeding" | "routing">;

export type ScannerPauseReason =
  | "user"
  | "emergency-stop"
  | "feeder-empty"
  | "no-card"
  | "card-missing"
  | "card-stuck-in-module-one"
  | "feed-failed"
  | "route-failed"
  | "identify-failed"
  | "jam"
  | "bin-full"
  | "scan-limit"
  | "sorter-limit"
  | "collection-locked"
  | "storage-unavailable"
  | "save-failed"
  | "sorter-disconnected"
  | "no-match"
  | "duplicate"
  | "second-attempt-unidentified"
  | "second-attempt-ambiguous"
  | "repack-complete"
  | "order-sort-not-on-list"
  | "order-sort-extra-copy"
  | "bin-data-unavailable"
  | "deploy"
  | "control-card"
  | "control-card-switch-failed"
  | `control-card-${ScannerControlCommandProblem | "unreadable"}`;

export interface RetainedScanSettingsNotice {
  noticeId: string;
  settings: PersistedScanSettings;
}

export type ForcedValuesAfterCollectionSwitch = Pick<
  ScannerControlCommand,
  "forcedFoilType" | "forcedSetCode"
>;

export interface PersistedScanSettingsState {
  settings: PersistedScanSettings;
  settingsRef: RefObject<PersistedScanSettings>;
  setFoilType: (foilType: string | null) => void;
  setPreferredSetCodes: (preferredSetCodes: string[]) => void;
  setCondition: (condition: CardCondition) => void;
  queueForcedValuesAfterCollectionSwitch: (
    forcedValues: ForcedValuesAfterCollectionSwitch | null,
  ) => void;
  retainedSettingsNotice: RetainedScanSettingsNotice | null;
  dismissRetainedSettingsNotice: () => void;
  resetScanSettings: () => void;
}

export interface ControlCardNotice {
  noticeId: string;
  command: ScannerControlCommand;
}

export interface ScannerTip {
  key: "holdCard" | "photoScan" | "qrCode" | "sorter";
  icon: IconName;
}

export interface ScanTipsSheetProps {
  visible: boolean;
  onClose: () => void;
}

export interface ScanFeedEntry {
  scanId: string;
  scannedAt: number;
  collectionGuid: string | null;
  gameKey?: string;
  card: PlayingCardWithDistance | null;
  binNumber?: number;
  capturedImageUrl?: string;
  lowConfidence?: boolean;
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition;
  isFoil?: boolean;
  foilType?: string;
  stamp?: string;
  alternatives: PlayingCardWithDistance[];
  saveState: ScanSaveState;
}

export type ScanFeedEntryPatch = Partial<
  Pick<ScanFeedEntry, "card" | "lowConfidence" | "alternatives" | "saveState" | "binNumber" | "condition" | "isFoil" | "foilType">
>;

export interface PendingSaveCallbacks {
  onQueued?: () => void;
}

export type ModelDownloadProgressListener = (bytesWritten: number, totalBytes: number) => void;

export type ScanModelsDownloadListener = (downloadedPercent: number) => void;

export interface ScanSessionState {
  phase: ScannerPhase;
  pauseReason: ScannerPauseReason | null;
  pauseDetail: string | null;
  feed: ScanFeedEntry[];
  sessionCount: number;
  modelError: string | null;
  modelDownloadPercent: number | null;
}

export interface PendingCardSave {
  kind: "card";
  key: string;
  userId?: string;
  orgId: string | null;
  collectionGuid: string;
  deviceGuid?: string;
  storageLocationGuid?: string;
  scannedWithSorter?: boolean;
  record: ScannedCard;
  attempts: number;
}

export interface PendingUnmatchedSave {
  kind: "unmatched";
  key: string;
  userId?: string;
  orgId: string | null;
  collectionGuid: string;
  deviceGuid?: string;
  record: UnmatchedCard;
  attempts: number;
}

export type PendingScanSave = PendingCardSave | PendingUnmatchedSave;

export interface CardSaveResult {
  success: boolean;
  message?: string;
  binLimitReached?: boolean;
  sorterLimitReached?: boolean;
  scanLimitReached?: boolean;
  storageLocationUnavailable?: boolean;
}

export interface PendingSavesContextValue {
  pendingCount: number;
  saveCard: (
    save: Omit<PendingCardSave, "kind" | "key" | "attempts" | "userId">,
    callbacks?: PendingSaveCallbacks,
  ) => Promise<CardSaveResult>;
  saveUnmatched: (
    save: Omit<PendingUnmatchedSave, "kind" | "key" | "attempts" | "userId">,
    callbacks?: PendingSaveCallbacks,
  ) => Promise<CardSaveResult>;
}

export interface ScanSessionInputs {
  capture: () => Promise<CapturedFrame>;
  grabLiveFrame: () => Promise<Image>;
}

export interface ScanSessionValue extends ScanSessionState {
  scansIntoPile: boolean;
  retryModelLoad: () => void;
  isRunning: boolean;
  canStart: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  tryScanAgain: () => void;
  emergencyStop: () => Promise<void>;
  resetAfterEmergencyStop: () => Promise<boolean>;
  scanOnce: () => void;
  feedOnce: () => Promise<void>;
  autoFeed: boolean;
  setAutoFeed: (value: boolean) => void;
  allowDuplicates: boolean;
  setAllowDuplicates: (value: boolean) => void;
  handScan: boolean;
  setHandScan: (value: boolean) => void;
  handScanBins: boolean;
  setHandScanBins: (value: boolean) => void;
  handScanActive: boolean;
  tracksHandScannedCards: boolean;
  hasBinPreset: boolean;
  binSet: BinSet | undefined;
  orderSortProgress: OrderSortProgress | null;
  pauseBinNumbers: number[];
  sortsCards: boolean;
  trackLiveCorners: LiveDetectionListener;
  forcedFoilType: string | null;
  setForcedFoilType: (foilType: string | null) => void;
  forcedSetCodes: string[];
  setForcedSetCodes: (setCodes: string[]) => void;
  scanCondition: CardCondition;
  scanCardmarketCondition: CardmarketCondition | null;
  setScanCondition: (condition: CardCondition, cardmarketCondition?: CardmarketCondition | null) => void;
  controlCardNotice: ControlCardNotice | null;
  retainedSettingsNotice: RetainedScanSettingsNotice | null;
  resetScanSettings: () => void;
  fullBinNumbers: number[];
  markFullBinsEmpty: () => Promise<boolean>;
  emptyBinsInSession: (binNumbers: number[]) => Promise<boolean>;
  binsHoldingCards: () => number[];
  binFillLevels: BinFillLevel[];
  binConfigs: BinConfig[];
  removal: ScanRemovalValue;
  holdStillProgress: number;
  heldHandScanRepeat: HeldHandScanRepeat | null;
  addHeldHandScanRepeat: () => void;
  updateFeedEntry: (scanId: string, patch: ScanFeedEntryPatch) => void;
}

export interface HeldHandScanRepeat {
  cardName: string;
}

export type ScanRemovalNoticeKind = "no-match" | "lookup-failed" | "removed";

export interface ScanRemovalNotice {
  noticeId: string;
  kind: ScanRemovalNoticeKind;
  cardName?: string;
  removedCount?: number;
}

export interface ScanRemovalInputs {
  collectionGuid: string | null;
  binConfigs: BinConfig[];
}

export interface ScanRemovalMatchedScan {
  matchedCard: PlayingCardWithDistance;
  alternativeMatches: PlayingCardWithDistance[];
}

export interface ScanRemovalValue {
  isEnabled: boolean;
  setIsEnabled: (value: boolean) => void;
  isActive: boolean;
  removalBinNumber: number | null;
  setRemovalBinNumber: (binNumber: number) => void;
  entries: ScanRemovalEntry[];
  queueMatchedCardForRemoval: (
    matchedCard: PlayingCardWithDistance,
    alternativeMatches: PlayingCardWithDistance[],
  ) => Promise<boolean>;
  replaceQueueWithMatchedScans: (matchedScans: ScanRemovalMatchedScan[]) => Promise<number>;
  showNoMatchNotice: () => void;
  notice: ScanRemovalNotice | null;
  selectCopyForEntry: (entryId: string, scanId: string) => void;
  dropEntry: (entryId: string) => void;
  isRemovingQueuedCopies: boolean;
  removeQueuedCopies: () => Promise<void>;
}

export interface ScanRemovalQueueSheetProps {
  visible: boolean;
  removal: ScanRemovalValue;
  collectionName: string;
  onClose: () => void;
  onRemoved?: (removedCount: number) => void;
}

export type StreamStatus = "connecting" | "connected" | "error";

export interface MonitorState {
  status: StreamStatus;
  collectionName: string | null;
  recentCards: ScannedCard[];
  unmatchedCount: number;
  viewerCount: number;
  errors: string[];
}

export interface LiveCorners {
  contour: CardContour;
  frameWidth: number;
  frameHeight: number;
}

export interface CoverTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface SmoothedCorners extends LiveCorners {
  opacity: number;
}

export interface HandScanTarget {
  scansIntoPile: boolean;
  scanPile: { scope: ScanPileScope | null };
  collection: { guid: string } | null | undefined;
}

export interface HandScanTracker {
  update: (corners: LiveCorners | null, canCapture: boolean, now?: number) => boolean;
  holdStillProgress: () => number;
  isWaitingForStillCard: () => boolean;
}

export type LiveDetectionListener = (
  corners: LiveCorners | null,
  liveFrame: LiveDetectedFrame | null,
) => LiveDetectionCadence | void;

export type LiveDetectionCadence = "fast" | "normal";

export interface SessionScansSheetProps {
  visible: boolean;
  entries: ScanFeedEntry[];
  collectionGuid: string | null;
  collectionName: string;
  gameKey: string | null;
  onClose: () => void;
  onOpenCard?: (entry: ScanFeedEntry) => void;
}

export interface ScannerControlsSheetProps {
  visible: boolean;
  running: boolean;
  canEmergencyStop: boolean;
  onEmergencyStop: () => void;
  canScan: boolean;
  onScanNow: () => void;
  onFeedOne: () => Promise<void>;
  autoFeed: boolean;
  onClose: () => void;
}

export interface ScanOptionsSheetProps {
  visible: boolean;
  running: boolean;
  autoFeed: boolean;
  onAutoFeedChange: (value: boolean) => void;
  allowDuplicates: boolean;
  onAllowDuplicatesChange: (value: boolean) => void;
  handScan: boolean;
  onHandScanChange: (value: boolean) => void;
  handScanBins: boolean;
  onHandScanBinsChange: (value: boolean) => void;
  hasBinPreset: boolean;
  sortsCards: boolean;
  removeMode: boolean;
  onRemoveModeChange: (value: boolean) => void;
  presetName: string | null;
  showPreset: boolean;
  cameraName: string | null;
  showCamera: boolean;
  setName: string;
  onChoosePreset: () => void;
  onChooseCamera: () => void;
  onChooseSet: () => void;
  onShowTips: () => void;
  onClose: () => void;
}

export type ScannerControlAction = "feed" | "drop" | "retract" | "neutral";

export interface CameraChoice {
  devices: CameraDevice[];
  device: CameraDevice | undefined;
  select: (id: string) => void;
}

export interface PhoneCameraResponderOptions {
  collectionGuid: string;
  enabled: boolean;
  capture: (request: PhoneCameraCaptureRequest) => Promise<string | null>;
}

export interface PhoneCameraCaptureRequest {
  maxCardSettleWaitMs: number;
  isSuperseded: () => boolean;
}

export interface PhoneCameraResponder {
  connected: boolean;
  sessionEnded: boolean;
  capturedCount: number;
  scanRegion: ScanRegion | null;
}

export type ScannerQrLink =
  | { kind: "storage-label"; storageLabel: StorageLabelTarget }
  | { kind: "order-pick"; orderPick: OrderPickLinkTarget }
  | { kind: "share-link"; shareLink: ParsedShareLinkUrl }
  | { kind: "public-share-link"; linkGuid: string }
  | { kind: "short-link"; shortCode: string }
  | { kind: "desktop-camera"; collectionGuid: string };

export type LiveFrameInspector = (image: Image, isCardDetected: boolean) => Promise<void>;

export interface ScannerQrWatcherOptions {
  active: boolean;
  onQrLink: (qrLink: ScannerQrLink) => void;
}

export interface ScannerQrWatcher {
  outputs: CameraOutput[];
  inspectLiveFrame?: LiveFrameInspector;
}

export interface HoldStillOutlineState {
  holdStillProgress?: number | null;
  isIdentifying?: boolean;
}

export interface LiveCardOutlineProps {
  grabLiveFrame: () => Promise<Image>;
  isActive: boolean;
  isPaused: boolean;
  color: string;
  holdStillProgress: number | null;
  isIdentifying: boolean;
  onDetection?: LiveDetectionListener;
  onLiveFrame?: LiveFrameInspector;
}

export interface RoutedCardTarget {
  binNumber: number;
  cardName?: string;
}

export type FeedCommand = Extract<SerialCommand, "feeder" | "auto-feed">;

export type SorterEventDetails = Omit<SerialEventReport, "collectionGuid" | "deviceGuid">;

export type BatchScanCardStatus = "pending" | "identifying" | "done" | "failed";
export type BatchScanMode = "add" | "remove";

export interface BatchScanCard {
  key: string;
  contour: CardContour;
  status: BatchScanCardStatus;
  outcome: IdentifyOutcome | null;
  correctedCard: PlayingCard | null;
  foilType: string | null;
  included: boolean;
}

export interface BatchScanProgress {
  stage: "finding" | "identifying";
  done: number;
  total: number;
}

export interface BatchScanPhotoInfo {
  uri: string;
  width: number;
  height: number;
}

export interface BatchScanPhotoProps {
  photo: BatchScanPhotoInfo;
  cards: BatchScanCard[];
  maxHeight: number;
  selectedKey: string | null;
  onSelectCard: (key: string) => void;
}

export interface BatchScanCardSheetProps {
  card: BatchScanCard | null;
  index: number;
  isRemoveMode: boolean;
  canSearch: boolean;
  canDetectAgain: boolean;
  onToggleIncluded: () => void;
  onChooseAlternative: (card: PlayingCard) => void;
  onSearch: () => void;
  onDetectAgain: () => void;
  onClose: () => void;
}

export interface KeptFrame {
  current: () => CapturedFrame | null;
  keep: (frame: CapturedFrame | null) => void;
  whileUsing: <T>(frame: CapturedFrame, work: () => Promise<T>) => Promise<T>;
}

export interface BatchScanRowProps {
  index: number;
  card: BatchScanCard;
  isRemoveMode: boolean;
  gameFoilTypes: string[];
  onToggleIncluded: () => void;
  onChooseFinish: () => void;
  onOpen: () => void;
}

export interface BatchScanCorrectionSheetProps {
  card: BatchScanCard | null;
  scope: CardSearchScope;
  defaultLanguage?: string;
  onSelect: (card: PlayingCard) => void;
  onClose: () => void;
}

export type ReadOrientationText = (
  orientation: OrientedPick["orientation"],
  embedding: number[],
  resolvedGameKey?: string,
) => Promise<CardTextSearchResult | null>;

export interface CameraTorch {
  hasTorch: boolean;
  isOn: boolean;
  supportsStrength: boolean;
  strengthPercent: number;
  toggle: () => void;
  setStrengthPercent: (percent: number) => void;
  onCameraStarted: () => void;
}

export interface SavedCameraTuning {
  zoom: number | null;
  isFocusLocked: boolean;
  lensPosition: number | null;
}

export type SavedCameraTuningByDeviceId = Record<string, SavedCameraTuning>;

export interface CameraTuning {
  isAvailable: boolean;
  appliedZoom: number | undefined;
  zoom: number;
  minimumZoom: number;
  maximumZoom: number;
  canZoom: boolean;
  canLockFocus: boolean;
  isFocusLocked: boolean;
  isFocusing: boolean;
  hasFocusFailed: boolean;
  lensPosition: number | null;
  setZoom: (zoom: number) => void;
  setFocusLocked: (isLocked: boolean) => void;
  setLensPosition: (lensPosition: number) => void;
  focusAgain: () => void;
  onCameraStarted: () => void;
}

export interface CameraTuningControlsProps {
  tuning: CameraTuning;
}

export interface CameraTuningPanelProps extends CameraTuningControlsProps {
  onCheckPrinting?: () => void;
}

export interface CameraTuningToggleProps extends CameraTuningControlsProps {
  isOpen: boolean;
  onToggle: () => void;
}

export interface ScanCaptureSource extends LiveFrameSource {
  photoOutput: CameraPhotoOutput;
  capture: () => Promise<CapturedFrame>;
  capturesVideoFrames: boolean;
}

export interface PrintingCheckInput {
  capture: () => Promise<CapturedFrame>;
  cardId: string;
  collectionGuid: string;
  region: ScanRegion;
  options: Omit<IdentifyOptions, "scope" | "matchesNeeded">;
}

export interface PrintingCheckOutcome {
  score: PrintingScoreResult;
  scan: IdentifyOutcome;
}

export interface PrintingCheckResultProps {
  outcome: PrintingCheckOutcome;
}

export interface TorchControlProps {
  torch: CameraTorch;
}

export interface TorchToggleProps extends TorchControlProps {
  variant?: "camera" | "neutral";
}

export interface CameraPickerToggleProps {
  camera: CameraChoice;
  variant?: "camera" | "neutral";
}

export interface CameraSourceControlsProps {
  camera: CameraChoice;
  torch: CameraTorch;
}

export interface LiveFrameSource {
  liveFrameOutput: CameraFrameOutput | null;
  grabLiveFrame: () => Promise<Image>;
}

export interface LiveFrameTargetResolution {
  width: number;
  height: number;
}

export interface PendingLiveFrame {
  resolve: (image: Image) => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
}

export interface CornerDetectionWithPixels {
  detection: CornerDetection;
  pixels: RgbaImage;
}

export interface LiveDetectedFrame extends CornerDetectionWithPixels {
  image: Image;
  retain: () => void;
}

export interface QueuedHandScanCard {
  context: string;
  liveFrame: LiveDetectedFrame;
  expectsDifferentCard: boolean;
  scanTargetKey: string;
}

export interface HandScanCaptureEvent {
  liveFrame: LiveDetectedFrame | null;
  expectsDifferentCard: boolean;
  context: string;
}

export interface HandScanCaptureInput {
  isActive: boolean;
  tracksCards: boolean;
  capturesVideoFrames: boolean;
  isReady: () => boolean;
  canQueue: () => boolean;
  targetKey?: () => string;
  captureContext?: () => string;
  onCapture: (event: HandScanCaptureEvent) => void;
}

export interface HandScanCaptureState {
  trackLiveCorners: LiveDetectionListener;
  holdStillProgress: number;
}

export interface AutomaticCardScanInput {
  collection: Collection | null;
  scanCapture: Pick<ScanCaptureSource, "capture" | "capturesVideoFrames">;
  isActive: boolean;
  captureContext?: () => string;
  onIdentified: (outcome: IdentifyOutcome, context: string) => void | Promise<void>;
  onFailed: () => void;
}

export interface AutomaticCardScan extends HandScanCaptureState {
  isIdentifying: boolean;
  scanAgain: () => void;
}

export interface CameraPermissionEmptyStateProps {
  canRequestPermission: boolean;
  onRequestPermission: () => void;
}

export interface ScanResultPanelProps {
  entry: ScanFeedEntry;
  isVisible: boolean;
  canRetry: boolean;
  isSwapping: boolean;
  showsAlternatives: boolean;
  showsFinish: boolean;
  onFix: () => void;
  onUndo: () => void;
  onRetry: () => void;
  onSearchByName: () => void;
  onPickAlternative: (card: PlayingCardWithDistance) => void;
  onDismiss: () => void;
  onOpenCard?: () => void;
  marking?: ScanPanelMarking;
}

export interface ScanMark {
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition;
  foilType?: string | null;
}

export type ScanMarkFields = Pick<ScanFeedEntry, "condition" | "cardmarketCondition" | "isFoil" | "foilType">;

export interface HeldScanMark {
  mark: ScanMark;
  previous: ScanMarkFields;
}

export interface ScanMarksInputs {
  feed: ScanFeedEntry[];
  updateFeedEntry: (scanId: string, patch: ScanFeedEntryPatch) => void;
  replacePileCard: (scanId: string, patch: ScanMarkFields) => void;
}

export interface ScanPanelMarking {
  isOpen: boolean;
  foilTypes: string[];
  onOpenChange: (isOpen: boolean) => void;
  onMark: (mark: ScanMark) => void;
}

export interface ScanMarkRowProps {
  entry: ScanFeedEntry;
  foilTypes: string[];
  onMark: (mark: ScanMark) => void;
}

export interface ScanMarkChipProps {
  label: string;
  accessibilityLabel?: string;
  isSelected: boolean;
  onSelect: () => void;
}

export interface ScanBinsSheetProps {
  visible: boolean;
  levels: BinFillLevel[];
  onEmptyBin: (binNumber: number) => void;
  onClose: () => void;
}

export interface SessionStatsProps {
  recap: ScanSessionRecap;
  onOpenSummary?: () => void;
}

export interface SessionStoryProps {
  slides: WrappedSlide[];
  recap: ScanSessionRecap;
  collectionName: string;
  onDone: () => void;
}

export interface SessionStorySlideProps {
  slide: WrappedStorySlide;
  collectionName: string;
}

export interface SessionRecapPayload {
  slides: WrappedSlide[];
  recap: ScanSessionRecap;
  collectionName: string;
}

export interface SessionRecapStoryProps extends SessionRecapPayload {
  onClose: () => void;
}

export interface SessionRecapSlideProps {
  slide: WrappedStorySlide;
  collectionName: string;
}

export interface SessionRecapMeshProps {
  slideType: WrappedStorySlide["type"];
}

export interface SessionRecapProgressProps {
  slideKeys: string[];
  index: number;
  progress: SharedValue<number>;
}

export interface SessionRecapProgressSegmentProps extends Pick<SessionRecapProgressProps, "index" | "progress"> {
  position: number;
}

export interface SessionRecapHero {
  text: string;
  finalText?: string;
  isNumber: boolean;
  caption?: string;
  detail?: string;
  price?: string;
}

export interface SessionRecapBarProps {
  fraction: number;
  color: string;
}

export interface SessionRecapOutroProps {
  recap: ScanSessionRecap;
  onDone: () => void;
}

export interface SessionStorySlideText {
  eyebrow?: string;
  title?: string;
  detail?: string;
}

export interface ScanResultAlternativesProps {
  alternatives: PlayingCardWithDistance[];
  disabled: boolean;
  onPick: (card: PlayingCardWithDistance) => void;
  onSearch: () => void;
}

export interface ScanSaveStateLineProps {
  entry: ScanFeedEntry;
}

export interface ScanSessionBarProps {
  summary: ScanSessionSummary;
  waitingToUploadCount: number;
  formattedValue: string | null;
  isPile?: boolean;
  onPress: () => void;
}

export interface CameraNoticeStackProps {
  notices: CameraNoticeStackItem[];
}

export interface CameraNoticeStackItem {
  key: string;
  element: ReactNode;
}

export interface ScanTargetSheetRow {
  key: string;
  icon: IconName;
  title: string;
  value?: string;
  onPress?: () => void;
}

export interface ScanTargetSheetProps {
  visible: boolean;
  rows: ScanTargetSheetRow[];
  onClose: () => void;
}

export interface CameraNoticeActionProps {
  label: string;
  accessibilityHint?: string;
  disabled?: boolean;
  isExpanded?: boolean;
  onPress: () => void;
}

export interface CameraEmptyStateFrameProps {
  children: ReactNode;
}

export interface CameraColorScopeProps {
  children: ReactNode;
}

export interface ScanPileStoreState {
  scope: ScanPileScope | null;
  languagesByGameKey?: Record<string, string>;
  cards: ScanPileCard[];
}

export interface ScanPileFilingChoices {
  collectionGuidsByGameLang: Record<string, string>;
  storageLocationGuid: string | null;
}

export interface ScanPileState {
  isEnabled: boolean;
  ownerKey: string | null;
  scope: ScanPileScope | null;
  game: Game | null;
  cards: ScanPileCard[];
  setScope: (scope: ScanPileScope) => void;
  setGame: (gameKey: string) => void;
  add: (card: ScanPileCard) => void;
  replace: (scanId: string, patch: Partial<ScanPileCard>) => void;
  remove: (scanIds: readonly string[]) => ScanPileCard[];
  restore: (cards: ScanPileCard[]) => void;
  clear: () => void;
}

export interface ScanPileFilingGroup {
  lang: string;
  gameKey: string;
  cards: ScanPileCard[];
  collections: Collection[];
  collectionGuid: string | null;
}

export interface ScanPileFilingProgress {
  filed: number;
  total: number;
}

export interface ScanPileFilingState {
  groups: ScanPileFilingGroup[];
  storageLocationGuid: string | null;
  canStore: boolean;
  storageLocations: StorageLocation[];
  setCollectionGuid: (gameKey: string, lang: string, collectionGuid: string) => void;
  setStorageLocationGuid: (storageLocationGuid: string | null) => void;
  readyCardCount: number;
  canFile: boolean;
  progress: ScanPileFilingProgress | null;
  file: () => Promise<ScanPileFilingResult>;
  fileIntoCollection: (collection: Collection) => Promise<ScanPileFilingResult>;
}

export interface ScanDestinationState {
  destination: ScanDestination;
  storageLocation: StorageLocation | null;
  storageLocations: StorageLocation[];
  canStore: boolean;
  sortsCards: boolean;
  storageLocationGuid: string | undefined;
  setDestination: (destination: ScanDestination) => void;
}

export interface ScanDestinationSheetProps {
  visible: boolean;
  scanDestination: ScanDestinationState;
  offersSortWithRules: boolean;
  onClose: () => void;
}

export interface RetryUnmatchedCardsState {
  progress: UnmatchedRetryProgress | null;
  isRetrying: boolean;
  start: (scanIds: string[]) => Promise<void>;
  stop: () => void;
}

export interface UnmatchedCardsInGridSetting {
  isEnabled: boolean;
  isLoading: boolean;
  setEnabled: (isEnabled: boolean) => void;
}

export interface UnmatchedScanSelectionState {
  isSelecting: boolean;
  selectedScanIds: string[];
  isSelected: (scanId: string) => boolean;
  startSelecting: () => void;
  stopSelecting: () => void;
  toggle: (scanId: string) => void;
  selectMany: (scanIds: string[]) => void;
  clear: () => void;
}

export interface UnmatchedBulkActionsInput {
  collectionGuid: string;
  scanIds: string[];
  startRetry: (scanIds: string[]) => Promise<void>;
  onFinished: () => void;
}

export interface UnmatchedBulkActionsState {
  isRemoving: boolean;
  confirmRetry: () => void;
  confirmRemove: () => void;
}

export interface ScanGiftWrapProps {
  scanId: string | null;
  isVisible: boolean;
  children: ReactNode;
}

export interface ScanGiftWrapSparkleProps {
  progress: SharedValue<number>;
  offsetX: number;
  offsetY: number;
  sparkle: PixelSprite;
}

export interface CameraSessionChipProps {
  label: string;
  icon?: IconName;
  accessibilityLabel: string;
  onPress: () => void;
}

export interface OrderSortProgressSheetProps {
  visible: boolean;
  binSet: BinSet;
  bins: BinConfig[];
  progress: OrderSortProgress;
  isScanRunning: boolean;
  onClose: () => void;
}

export interface SorterLedToggle {
  isOn: boolean;
  toggle: () => void;
}

export interface SorterLedControl {
  isOn: boolean;
  toggle: SorterLedToggle | null;
  lightBeforeFirstFeed: () => Promise<void>;
}

export interface AppliedSorterLedState {
  isOn: boolean;
  brightness: number;
}

export interface SorterLedToggleButtonProps {
  leds: SorterLedToggle | null;
}
