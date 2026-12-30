import type {
  Collection as ScanPileCollection,
  Game as ScanPileGame,
  StorageLocation as ScanPileStorageLocation,
  ScanPileCard,
  ScanPileFilingResult,
  ScanTiming,
  LedRuleEvent,
  ScanPileScope,
  ScanSaveState,
  ScanSessionSummary,
  OcrRegionReadouts,
  BinFillLevel,
  CardStatsAggregate,
} from "@magic-vault/shared";
import type { CAMERA_IMAGE_CONTROL_KEYS } from "@/lib/constants/scanner";
import type { HotkeyId } from "@/lib/interfaces/hotkeys";
import type { AppToast } from "@/lib/interfaces/toast";
import type { CardViewMode, ReviewSession } from "@/lib/interfaces/cards";
import type { SessionViewer } from "@/lib/interfaces/collections";
import type {
  OrderSortProgress,
  BinConfig,
  ScanGiftReveal,
  ScanGiftRevealTheme,
  PixelSprite,
  RecentSorter,
  CardCondition,
  CardmarketCondition,
  DesktopDocumentScanArchiveRequest,
  PersistedScanSettings,
  CardTag,
  CardFilters,
  CommLogEntry,
  EmptyBinOptions,
  CardContour,
  Point,
  CornerDetection,
  CardScannerProps,
  CardSearchResult,
  RouteOptions,
  ScanAttemptResult,
  ScanOrientation,
  SerialMessageListener,
  SerialRequestResult,
  UnmatchedRetryProgress,
  UnmatchedScanDetails,
  UnmatchedScanDiagnostics,
  BinRoute,
  Collection,
  CollectionCardsPage,
  CollectionCardsQuery,
  FieldMeta,
  GroupedScannedCard,
  PlayingCard,
  PlayingCardWithDistance,
  ScanRegion,
  FoilDetection,
  MatchedScanDetails,
  ScannedCard,
  ScannerStatus,
  ScanVectorizeSource,
  Result,
  UnmatchedCard,
  DesktopBridge,
  DesktopDocumentScanErrorReason,
  DesktopDocumentScanner,
  DesktopDocumentScannerFeedResult,
  DesktopDocumentScannerSheetSide,
  DesktopDocumentScanRequest,
  CardTextSearchResult,
  PiHostSummary,
} from "@magic-vault/shared";
import type { ComponentProps, DOMAttributes, ReactNode, RefObject } from "react";
import type {
  PreTestHook,
  SorterLimitReason,
  StationAttention,
  StationAttentionDetails,
} from "@/lib/interfaces/stations";
import type { Device } from "@/lib/interfaces/calibration";
import type { TFunction } from "i18next";

export type PhoneCameraCaptureStatus =
  | "idle"
  | "waiting"
  | "connected"
  | "error";

export type PhoneLocalCameraStatus =
  | "requesting-camera"
  | "camera-error"
  | "ready"
  | "disconnected";

export type CameraStatus = "idle" | "requesting" | "ready" | "error";
export type CameraSource = "local" | "phone" | "document-scanner";

export interface CameraRange {
  min: number;
  max: number;
  step: number;
}

export interface PiCameraReady {
  focusMode?: "auto" | "manual";
  lensPosition?: number;
  status: "ready";
  label: string;
  width: number;
  height: number;
  focus: CameraRange | null;
  zoom: CameraRange | null;
  zoomLevel?: number;
  imageControlRanges: CameraImageControlRanges;
  imageControlValues: CameraImageControlValues;
}

export type PiCameraHealth = PiCameraReady | { status: "down" | "absent" };

export interface PendingFocusDistance {
  value: number | null;
}

export interface CameraFocusControlProps {
  onFocusChange?: (value: number | null) => void;
  previewOnly?: boolean;
  disabled?: boolean;
  className?: string;
}

export interface CameraZoomControlProps {
  className?: string;
}

export type CameraImageControlKey = (typeof CAMERA_IMAGE_CONTROL_KEYS)[number];
export type CameraImageControlRanges = Record<
  CameraImageControlKey,
  CameraRange | null
>;
export type CameraImageControlValues = Record<
  CameraImageControlKey,
  number | null
>;
export type CameraImageControlChange = "auto" | "lock" | number;

export interface CameraImageControlRequestQueue {
  isApplying: boolean;
  pendingChange: CameraImageControlChange | null;
}

export interface CameraImageControlProps {
  controlKey: CameraImageControlKey;
  className?: string;
}

export type CameraTrackSettings = MediaTrackSettings & {
  focusDistance?: number;
  zoom?: number;
  exposureTime?: number;
  colorTemperature?: number;
};

export interface CameraResolution {
  width: number;
  height: number;
}

export type CameraTrackCapabilities = MediaTrackCapabilities & {
  focusMode?: string[];
  focusDistance?: CameraRange;
  zoom?: CameraRange;
  exposureMode?: string[];
  exposureTime?: CameraRange;
  whiteBalanceMode?: string[];
  colorTemperature?: CameraRange;
};

export interface CameraContextValue {
  claimPiCameraStream: () => () => void;
  claimLinkedPiCalibrationCamera: () => () => void;
  linkedPiCameraGuid: string | null;
  stream: MediaStream | null;
  status: CameraStatus;
  errorMessage: string;
  focusRange: CameraRange | null;
  focusDistance: number | null;
  zoomRange: CameraRange | null;
  zoomLevel: number | null;
  imageControlRanges: CameraImageControlRanges;
  imageControlValues: CameraImageControlValues;
  cameras: MediaDeviceInfo[];
  camerasInUseElsewhere: MediaDeviceInfo[];
  refreshCameraList: () => Promise<void>;
  isRefreshingCameraList: boolean;
  selectedCameraId: string | null;
  setFocusDistance: (value: number | null) => void;
  setZoomLevel: (value: number) => void;
  changeImageControl: (
    key: CameraImageControlKey,
    change: CameraImageControlChange,
  ) => void;
  selectCamera: (deviceId: string, persist?: boolean) => Promise<boolean>;
  applyFocusDistance: (value: number | null, persist?: boolean) => Promise<void>;
  retryCamera: () => Promise<void>;
  stopCamera: () => void;
  cameraSource: CameraSource;
  phonePairingStatus: PhoneCameraCaptureStatus;
  phonePairingUrl: string | null;
  startPhonePairing: () => void;
  stopPhonePairing: () => void;
  phoneCapturesWhenCardSettles: boolean;
  requestPhoneCapture: (options?: PhoneCameraCaptureOptions) => Promise<string | null>;
  sendPhoneScanRegion: (region: ScanRegion) => void;
  documentScannerOptions: DocumentScannerOption[];
  documentScannerMode: DocumentScannerMode | null;
  isSimulatedDocumentScanner: boolean;
  feedDocumentScannerCard: () => Promise<DesktopDocumentScannerFeedResult>;
  prefetchDocumentScannerCard: () => void;
  discardPrefetchedDocumentScannerCard: () => void;
  scanFlatbedCard: () => Promise<DesktopDocumentScannerFeedResult>;
  previewFlatbedGlass: () => Promise<DesktopDocumentScannerFeedResult>;
  flatbedPlacement: FlatbedPlacement | null;
  saveFlatbedPlacement: (placement: FlatbedPlacement) => void;
  feederCardSetup: FeederCardSetup;
  isFeederCardSetupSaved: boolean;
  saveFeederCardSetup: (setup: FeederCardSetup) => void;
  testFeederCardSetup: (
    setup: FeederCardSetup,
  ) => Promise<FeederCardSetupTestScan>;
  takeDocumentScannerPages: () => DocumentScannerPages | null;
}

export interface DocumentScanSavedImages {
  savedImageUrl?: string;
  capturedBackImageUrl?: string;
  backMirrorAxis?: ScanPageMirrorAxis;
  cardContour?: CardContour;
}

export type ScanPageSource = File | ImageBitmap;

export interface DocumentScannerPages {
  face: ScanPageSource;
  otherSide: ScanPageSource | null;
  otherSideMirrorAxis?: ScanPageMirrorAxis;
  dpi?: number;
  detectsCardOnce?: boolean;
  reportCardPosition?: (cardOnPage: CardContour) => void;
}

export interface FeederScanLaneState {
  observedCardCount: number;
  halfWidthMm: number;
  widthMm: number | null;
  hasFailed: boolean;
}

export interface FeederCardSpan {
  leftMm: number;
  rightMm: number;
  pageWidthMm: number;
}

export interface FeederCardSpanInput {
  cardOnPage: CardContour;
  pageWidthPx: number;
  pageHeightPx: number;
  rotationDegrees: FeederCardRotationDegrees;
  dpi: number;
}

export interface DocumentScannerFeedTiming {
  finish: (result: DesktopDocumentScannerFeedResult) => void;
}

export interface MatchScope {
  collectionGuid?: string;
  pileScope?: ScanPileScope;
  preferredSetCodes?: string[];
  preferredFoilType?: string | null;
  matchGameKeys?: string[];
}

export interface QrDecodeWorkerRequest {
  decodeId: number;
  pixels: ArrayBuffer;
  width: number;
  height: number;
}

export interface QrDecodeWorkerResponse {
  decodeId: number;
  text: string | null;
  failed: boolean;
}

export interface PendingQrDecode {
  image: ImageData;
  resolve: (text: string | null) => void;
}

export interface QrDecodeWorkerScope {
  onmessage: ((event: MessageEvent<QrDecodeWorkerRequest>) => void) | null;
  postMessage: (message: QrDecodeWorkerResponse) => void;
}

export interface ScanTimerStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => number;
  getSinceStartMs: (now: number) => number;
}

export interface WritableScanTimerStore extends ScanTimerStore {
  set: (elapsedMs: number) => void;
  markStarted: (startedAt: number) => void;
  markStopped: (stoppedAt: number) => void;
  clearSinceStart: (restartAt: number | null) => void;
}

export type ScanRateMode = "active" | "sinceStart";

export type AddScanToPile = (
  matches: PlayingCardWithDistance[],
  capturedImageUrl?: string,
  vectorizedOn?: ScanVectorizeSource,
  details?: MatchedScanDetails,
  capturedBackImageUrl?: string,
) => void;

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
  game: ScanPileGame | null;
  cards: ScanPileCard[];
  setScope: (scope: ScanPileScope) => void;
  setGame: (gameKey: string) => void;
  add: (card: ScanPileCard) => void;
  replace: (scanId: string, patch: Partial<ScanPileCard>) => void;
  remove: (scanIds: readonly string[]) => ScanPileCard[];
  restore: (cards: ScanPileCard[]) => void;
}

export interface ScanPileFilingGroup {
  lang: string;
  gameKey: string;
  cards: ScanPileCard[];
  collections: ScanPileCollection[];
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
  storageLocations: ScanPileStorageLocation[];
  setCollectionGuid: (gameKey: string, lang: string, collectionGuid: string) => void;
  setStorageLocationGuid: (storageLocationGuid: string | null) => void;
  readyCardCount: number;
  canFile: boolean;
  progress: ScanPileFilingProgress | null;
  file: () => Promise<ScanPileFilingResult>;
  fileIntoCollection: (collection: Collection) => Promise<ScanPileFilingResult>;
}

export interface SessionScanEntry {
  scanId: string;
  scannedAt: number;
  collectionGuid: string | null;
  gameKey?: string;
  card: PlayingCardWithDistance | null;
  binNumber?: number;
  capturedImageUrl?: string;
  lowConfidence: boolean;
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition;
  isFoil?: boolean;
  foilType?: string;
  stamp?: string;
  alternatives: PlayingCardWithDistance[];
  saveState: ScanSaveState;
}

export type SessionScanEntryPatch = Partial<
  Pick<SessionScanEntry, "card" | "lowConfidence" | "alternatives" | "saveState" | "condition" | "cardmarketCondition" | "isFoil" | "foilType" | "stamp">
>;

export interface ScanCardMark {
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  foilType?: string | null;
}

export interface SessionScansStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => SessionScanEntry[];
  add: (entry: SessionScanEntry) => void;
  update: (scanId: string, patch: SessionScanEntryPatch) => void;
  clear: () => void;
}

export interface PendingScanSaveCallbacks {
  onQueued?: () => void;
}

export interface CardDeletionOptions {
  message?: string;
  onHidden?: () => void;
  onRestored?: () => void;
}

export interface MobileScanSessionChipsProps {
  gameFoilTypes?: string[] | null;
}

export interface MobileScanResultPanelProps {
  gameFoilTypes?: string[] | null;
  entry: SessionScanEntry;
  canRetry: boolean;
  canChange: boolean;
  showsAlternatives: boolean;
  isSwapping: boolean;
  onFix: () => void;
  onUndo: () => void;
  onRetry: () => void;
  onPickAlternative: (card: PlayingCardWithDistance) => void;
  onDismiss: () => void;
  cardDetailsPath: string | null;
  marking?: MobileScanMarking;
}

export interface MobileScanMarking {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onMark: (mark: ScanCardMark) => void;
}

export interface MobileScanMarkRowProps {
  entry: SessionScanEntry & { card: PlayingCardWithDistance };
  foilOptions: string[];
  onMark: (mark: ScanCardMark) => void;
}

export interface MobileScanMarkChipProps {
  label: string;
  accessibleName?: string;
  isSelected: boolean;
  onSelect: () => void;
}

export interface MobileSessionStatsProps {
  entries: SessionScanEntry[];
  gameKey: string | null;
  collectionName: string;
}

export interface SwipeToDismissPointerStart {
  pointerId: number;
  x: number;
  y: number;
  axis: "x" | "y" | null;
}

export interface SwipeToDismissState {
  offset: number;
  isDragging: boolean;
  surfaceHandlers: Pick<
    DOMAttributes<HTMLElement>,
    "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onClickCapture"
  >;
  onTransitionEnd: () => void;
}

export interface MobileScanAlternativesProps {
  alternatives: PlayingCardWithDistance[];
  disabled: boolean;
  onPick: (card: PlayingCardWithDistance) => void;
  onSearch: () => void;
}

export interface MobileScanSessionBarProps {
  summary: ScanSessionSummary;
  waitingToUploadCount: number;
  onOpen: () => void;
}

export interface MobileScanNoticeStackProps {
  notices: MobileScanNoticeItem[];
}

export interface MobileScanNoticeItem {
  key: string;
  element: ReactNode;
}

export interface MobileScanTargetSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canChangeCollection: boolean;
  isRunning: boolean;
  onChooseCollection: () => void;
  onOpenRemovalQueue: () => void;
}

export interface TorchConstraintSet extends MediaTrackConstraintSet {
  torch?: boolean;
}

export interface CameraTorchControl {
  isSupported: boolean;
  isOn: boolean;
  toggle: () => void;
}

export interface OrderSortMissingDialogProps {
  open: boolean;
  progress: OrderSortProgress;
  onOpenChange: (open: boolean) => void;
}

export interface ScannedCardsContextValue {
  sessionScans: SessionScansStore;
  orderSortProgress: OrderSortProgress | null;
  unmatchedCards: UnmatchedCard[];
  unmatchedCount: number;
  isLoading: boolean;
  autoFeed: boolean;
  forceFoilType: string | null;
  forceSetCodes: string[];
  scanCondition: CardCondition;
  scanCardmarketCondition: CardmarketCondition | null;
  scanTimer: ScanTimerStore;
  isTimerActive: boolean;
  recentScanTimes: number[];
  sessionScanCount: number;
  lastRoutedBin: LastRoutedBin | null;
  setScannerRunning: (running: boolean) => void;
  resetSessionStats: () => void;
  setAutoFeed: (enabled: boolean) => void;
  setForceFoilType: (foilType: string | null) => void;
  setForceSetCodes: (setCodes: string[]) => void;
  setForceSetCodesAfterCollectionSwitch: (setCodes: string[]) => void;
  setScanCondition: (condition: CardCondition, cardmarketCondition?: CardmarketCondition | null) => void;
  addCard: (
    card: PlayingCardWithDistance,
    capturedImageUrl?: string,
    alternativeMatches?: PlayingCardWithDistance[],
    vectorizedOn?: ScanVectorizeSource,
    details?: MatchedScanDetails,
    capturedBackImageUrl?: string,
    earlyRoute?: EarlyRoutedScan,
    timing?: ScanTiming,
  ) => ScanPlacement | null;
  routeCardEarly: (
    candidates: PlayingCardWithDistance[],
    details: MatchedScanDetails,
    timing?: ScanTiming,
  ) => EarlyRoutedScan | null;
  addUnmatchedCard: (
    capturedImageUrl?: string,
    vectorizedOn?: ScanVectorizeSource,
    details?: UnmatchedScanDetails,
    capturedBackImageUrl?: string,
    timing?: ScanTiming,
  ) => ScanPlacement | null;
  removeUnmatchedCard: (scanId: string) => Promise<boolean>;
  removeAllUnmatchedCards: () => Promise<boolean>;
  identifyUnmatchedCard: (
    scanId: string,
    card: PlayingCard,
  ) => Promise<boolean>;
  promptAddedCardBin: (collectionGuid: string, added: ScannedCard) => boolean;
  sendCatchAllBin: () => void;
  endStorageBatch: (binNumber: number) => void;
  sendCardToBin: (binNumber: number, cardName: string) => void;
  binLimitReached: BinConfig | null;
  resolveBinLimit: (options: EmptyBinOptions) => Promise<boolean>;
  dismissBinLimit: () => void;
  fullBins: number[] | null;
  fullBinCount: number;
  emptyNextFullBin: (options: EmptyBinOptions) => Promise<boolean>;
  emptyAllFullBins: () => Promise<boolean>;
  dismissFullBins: () => void;
  countCardsInBin: (binNumber: number) => number;
  registerCardArrivedHook: (fn: () => void) => () => void;
  registerFeedSource: (feedSource: FeedSource, options?: FeedSourceOptions) => () => void;
  setPendingCardArrival: (arrival: Promise<string | null>) => void;
  feedOneCard: () => Promise<SerialRequestResult>;
  registerPauseHook: (fn: () => void) => () => void;
  registerResumeHook: (fn: () => void) => () => void;
  pause: () => void;
  pauseForAttention: (attention: StationAttentionDetails) => void;
  resume: () => void;
  emergencyStop: () => Promise<void>;
  resetAfterEmergencyStop: () => Promise<boolean>;
  isEmergencyStopped: boolean;
  attention: StationAttention | null;
  reopenAttention: () => void;
  reportScannerError: (message: string | null) => void;
  playLedRuleEvent: (event: LedRuleEvent) => void;
  isFeedHalted: () => boolean;
  clearFeedHalt: () => void;
  showJamToast: (options: JamToastOptions) => void;
  removeCard: (scanId: string) => void;
  removeCards: (scanIds: string[]) => Promise<boolean>;
  deleteCards: (
    scanIds: string[],
    collectionGuid?: string,
    options?: CardDeletionOptions,
  ) => void;
  moveCardsToCollection: (
    input: MoveCardsToCollectionInput,
  ) => Promise<number | null>;
  correctCard: (scanId: string, card: PlayingCard) => void;
  confirmCard: (scanId: string) => void;
  markCardReviewed: (scanId: string) => void;
  setCardFoilType: (scanId: string, foilType: string | null) => void;
  setCardsFoilType: (scanIds: string[], foilType: string | null) => void;
  setCardCondition: (scanId: string, condition: CardCondition, cardmarketCondition?: CardmarketCondition | null) => void;
  setCardsCondition: (
    scanIds: string[],
    condition: CardCondition,
    cardmarketCondition?: CardmarketCondition | null,
  ) => void;
  markScannedCard: (scanId: string, mark: ScanCardMark) => void;
  setCardLanguage: (scanId: string, language: string) => void;
  setCardStamp: (scanId: string, stamp: string | null) => void;
  setCardsTags: (scanIds: string[], tags: CardTag[], enabled: boolean) => void;
  clearCards: () => void;
}

export type ScannedCardEdits = Pick<
  ScannedCardsContextValue,
  | "confirmCard"
  | "setCardsFoilType"
  | "setCardsCondition"
  | "setCardsTags"
  | "deleteCards"
  | "moveCardsToCollection"
>;

export type SerialBoardType = "esp32" | "uno_r4" | "raspberry_pi";

export type SerialTransportType =
  | "serial"
  | "bluetooth"
  | "cloud"
  | "pi"
  | "pi-sorter";

export interface SerialConnectOptions {
  controllerId?: string;
  skipAutoTest?: boolean;
  background?: boolean;
  recentDeviceGuid?: string;
}

export type FlashFailureReason =
  | "wrong-chip"
  | "no-bootloader"
  | "port-unavailable"
  | "download-failed"
  | "invalid-image"
  | "flash-failed"
  | "verify-failed";

export interface FirmwareManifest {
  size: number;
  sha256: string;
}

export interface FlashEsp32Result {
  success: boolean;
  error?: string;
  reason?: FlashFailureReason;
  chip?: string;
  reconnectedVersion?: string;
}

export type FirmwareFlashState = "idle" | "flashing" | "success" | "error";

export interface FirmwareOption {
  key: string;
  version: string | null;
  firmwareUrl: string;
  isBundled: boolean;
}

export interface FlashImagePart {
  data: Uint8Array;
  address: number;
}

export interface FlashProgressCallbacks {
  onLog: (line: string) => void;
  onClearLog: () => void;
  onProgress: (fraction: number | null) => void;
}

export type ConnectTestRunner = (
  forTransport: ByteTransport,
  forDevice: Device | undefined,
) => Promise<void>;

export interface TestResult {
  ok: boolean;
  error: string | null;
  blockedModule: number | null;
  servoDriverMissing: boolean;
}

export type FirmwareCheckResult =
  | { status: "ok"; version: string }
  | { status: "noVersion" | "noResponse" | "busy" | "disconnected" };

export interface PushTest {
  module: number;
  direction: "left" | "right";
  paddleOpenDelay: number;
  pusherHoldDuration: number;
  paddleCloseDelay: number;
}

export interface SerialContextValue {
  controllerId: string | null;
  isConnected: boolean;
  isReady: boolean;
  isTestRunning: boolean;
  sensorBlockedModule: number | null;
  reopenSensorBlockedToast: () => void;
  firmwareVersion: string | null;
  board: SerialBoardType | null;
  hasWifi: boolean;
  deviceId: string | null;
  transport: SerialTransportType | null;
  connect: (options?: SerialConnectOptions) => Promise<void>;
  connectBluetooth: (options?: ConnectBluetoothOptions) => Promise<void>;
  connectCloud: (
    deviceGuid: string,
    options?: { skipAutoTest?: boolean },
  ) => Promise<boolean>;
  disconnect: () => Promise<void>;
  sendRoute: (
    route: BinRoute,
    options?: RouteOptions,
  ) => Promise<unknown | null>;
  sendPushTest: (test: PushTest) => Promise<unknown | null>;
  sendRawCommand: (
    line: string,
    timeoutMs: number,
  ) => Promise<RawCommandResult>;
  isRouteBusy: () => boolean;
  readIR: () => Promise<boolean[] | null>;
  sendNeutral: () => Promise<boolean>;
  sendEmergencyStop: () => Promise<boolean>;
  sendTest: () => Promise<TestResult>;
  runTest: () => Promise<void>;
  holdHardwareBench: () => () => void;
  checkFirmwareVersion: () => Promise<FirmwareCheckResult>;
  sendCommand: (data: string) => Promise<boolean>;
  sendRequest: (
    command: object,
    timeoutMs?: number,
  ) => Promise<SerialRequestResult>;
  runWhenIdle: <T>(task: () => Promise<T>) => Promise<T | null>;
  runAfterRoutes: <T>(task: () => Promise<T>) => Promise<T>;
  subscribe: (listener: SerialMessageListener) => () => void;
  registerPreTestHook: (fn: PreTestHook) => () => void;
  getCommLog: () => CommLogEntry[];
  subscribeCommLog: (listener: () => void) => () => void;
  isFlashing: boolean;
  flashProgress: number | null;
  flashLog: string[];
  flashEsp32: (firmwareUrl: string) => Promise<FlashEsp32Result>;
}

export interface ScannerControlsProps {
  status: ScannerStatus;
  orientation?: "horizontal" | "vertical";
  isConnected: boolean;
  isReady: boolean;
  isFeeding: boolean;
  isClearingDevice: boolean;
  onForceScan: () => void;
  onAddAgain?: () => void;
  onPause: () => void;
  onResume: () => void;
  onFeed: () => void;
  onClearDevice: () => void;
  sessionFeed?: boolean;
  standaloneFeeder?: boolean;
  canFeedStandalone?: boolean;
  sessionLive?: boolean;
  onStop?: () => void;
  onEmergencyStop?: () => void;
  emergencyStopped?: boolean;
  onResetAfterEmergencyStop?: () => void;
  isResettingSorter?: boolean;
  onAutoFeedChange?: (enabled: boolean) => void;
  ledToggle?: SorterLedToggle | null;
  flatbedScan?: FlatbedScanFlow;
  onCalibrateFlatbed?: () => void;
  onSetUpFeederCard?: () => void;
  duplicatesSetting?: ScanDuplicatesSetting;
}

export interface ScanDuplicatesSetting {
  isAllowed: boolean;
  onChange: (isAllowed: boolean) => void;
}

export interface ScannerControlButtonProps {
  tooltip: string;
  hotkey?: HotkeyId;
  onClick: () => void;
  disabled?: boolean;
  selected?: boolean;
  children: ReactNode;
}

export interface CameraMenuItemsProps {
  hostControlled?: boolean;
  isCameraActive: boolean;
  cameras: MediaDeviceInfo[];
  documentScannerOptions: DocumentScannerOption[];
  isFlatbedSelected: boolean;
  selectedCameraId: string | null;
  phonePairingStatus: PhoneCameraCaptureStatus;
  scanningBlocked: boolean;
  onCameraConnect: () => void;
  onCameraDisconnect: () => void;
  onCameraSelect: (deviceId: string) => void;
  onCalibrateFlatbed: () => void;
  isFeederSelected: boolean;
  onSetUpFeederCard: () => void;
  onOpenPhonePairing: () => void;
}

export interface ScanSecondAttemptHoldView {
  reason: import("@magic-vault/shared").ScanSecondAttemptReason;
  cardName: string | null;
}

export interface SecondAttemptActionsProps {
  onTryAgain: () => void;
  onSortAnyway: () => void;
  disabled?: boolean;
  actionClassName?: string;
}

export interface ScanSecondAttemptHoldControls
  extends ScanSecondAttemptHoldView,
    SecondAttemptActionsProps {}

export interface ScannerOverlayProps {
  status: ScannerStatus;
  pauseReason?: string;
  pauseFix?: { label: string; onClick: () => void };
  secondAttemptHold?: ScanSecondAttemptHoldControls | null;
  errorMessage: string;
  isCameraActive: boolean;
  isConnected: boolean;
  isReady: boolean;
  sensorBlockedModule: number | null;
  onResolveSensorBlocked: () => void;
  firmwareVersion: string | null;
  hasCatchAll: boolean;
  autoFeed: boolean;
  cameraSource: CameraSource;
  phonePairingStatus: PhoneCameraCaptureStatus;
  hasStillPhoto: boolean;
  flatbedScan?: FlatbedScanFlow;
  dailyLimitReached: boolean;
  onRetryError: () => void;
  cameraMenu: CameraMenuItemsProps;
  onOpenPhonePairing: () => void;
  onConnectScanner: (recentDeviceGuid?: string) => void;
  onConnectScannerBluetooth: (bluetoothDevice?: BluetoothDevice) => void;
  onConnectScannerCloud: (deviceGuid: string) => void;
  bluetoothSupported: boolean;
  handScanActive: boolean;
  tracksHandScannedCards?: boolean;
  lastRoutedBin: LastRoutedBin | null;
  onEnableHandScan: () => void;
  sessionLive?: boolean;
  sessionDetail?: string | null;
  piReady?: boolean;
  region?: ScannerOverlayRegion;
}

export type ScannerOverlayRegion = "all" | "viewer" | "status-strip";

export interface SetStats {
  code: string;
  name: string;
  count: number;
  value: number;
}

export interface ScanStats {
  totalCount: number;
  uniqueCount: number;
  totalValue: number;
  avgValue: number;
  hasPricing: boolean;
  mostValuable: { name: string; price: number } | null;
  sets: SetStats[];
  rarities: {
    key: string;
    label: string;
    bg: string;
    textClass: string;
    count: number;
  }[];
  colors: {
    key: string;
    label: string;
    bg: string;
    textClass: string;
    count: number;
  }[];
  foilTypes: { key: string; label: string; count: number }[];
  conditions: { key: string; count: number }[];
  cardmarketConditions: { key: string; count: number }[];
  languages: { key: string; count: number }[];
  foilCount: number;
  nonFoilCount: number;
}

export type CardFacetStats = Pick<
  ScanStats,
  "rarities" | "colors" | "foilTypes" | "conditions" | "cardmarketConditions" | "languages" | "foilCount" | "nonFoilCount"
>;

export type CardFacetAggregate = Pick<CardStatsAggregate, keyof CardFacetStats>;

export interface BinCardCounts {
  counts: Map<number, number>;
  storageBatchStarts: Map<number, number[]>;
  updatedAt: number;
}

export interface SessionStorageBatchStart {
  binNumber: number;
  cardIndex: number;
  lastEmptiedAt: number | null;
}

export interface ComputedBinFillLevels {
  levels: BinFillLevel[];
  countsUpdatedAt: number;
}

export interface PendingBinCard {
  binNumber: number;
  scannedAt: number;
  unsaved: boolean;
  savedAt: number | null;
}

export interface LastRoutedBin {
  binNumber: number;
  at: number;
}

export interface BinLevelLayout {
  rows: (number | undefined)[][];
  bottom: number[];
}

export interface BinLevelCellProps {
  level: BinFillLevel;
  isCatchAll: boolean;
  isDisabled: boolean;
  claimedLocationName: string | null;
  flashKey: number | null;
  onEmpty: (binNumber: number) => void;
  className?: string;
}

export interface BinLevelGridProps {
  className?: string;
}

export interface SerialRecoveryMark {
  hardwareId: string;
  until: number;
}

export interface RawCommandResult {
  status: "ok" | "disconnected" | "busy" | "noResponse";
  line: string | null;
}

export interface CommLogEntriesProps {
  entries: CommLogEntry[];
}

export interface CommLogViewProps {
  entries: CommLogEntry[];
  className?: string;
}

export type ConnectionStatus = "connecting" | "connected" | "error" | "closed";

export interface SessionError {
  id: string;
  message: string;
  timestamp: number;
}

export interface SessionMonitorState {
  collection: Collection | null;
  recentCards: ScannedCard[];
  cardsVersion: number;
  scannedCardsVersion: number;
  unmatchedVersion: number;
  unmatchedScanVersion: number;
  unmatchedCards: UnmatchedCard[];
  unmatchedCount: number;
  viewers: SessionViewer[];
  errors: SessionError[];
  status: ConnectionStatus;
}

export interface MonitorCardsSource {
  collectionGuid: string;
  shareToken?: string | null;
}

export interface MonitorCardsState {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  sortKey: string | null;
  setSortKey: (key: string | null) => void;
  sortableFields: FieldMeta[];
  filterableFields: FieldMeta[];
  showsAdvancedFilters: boolean;
  filters: CardFilters;
  setFilters: (filters: CardFilters) => void;
  activeFilterCount: number;
  cardsQuery: CollectionCardsQuery;
  viewMode: CardViewMode;
  setViewMode: (mode: CardViewMode) => void;
  groupDuplicates: boolean;
  setGroupDuplicates: (grouped: boolean) => void;
  entries: GroupedScannedCard[];
  isLoading: boolean;
  isRefreshing: boolean;
  hasMoreCards: boolean;
  isLoadingMoreCards: boolean;
  loadMoreCards: () => void;
  stats: ScanStats | null;
  cardCount: number;
  matchingCount: number;
  needsReviewCount: number;
  openScanId: string | undefined;
  setOpenScanId: (scanId: string | null) => void;
}

export interface MobileSessionMonitorProps {
  session: SessionMonitorState;
  cards: MonitorCardsState;
  collectionGuid: string;
  header?: ReactNode;
  toolbarLeading?: ReactNode;
  notice?: ReactNode;
  binCount?: number;
  canEditCards: boolean;
  backHref?: string;
}

export interface MobileMonitorCardsProps {
  cards: MonitorCardsState;
  status: ConnectionStatus;
  binCount?: number;
  canEditCards: boolean;
  onStartReview?: () => void;
  unmatchedCount: number;
  onOpenUnmatched?: () => void;
  collectionGuid: string;
  isPrivate?: boolean;
}

export interface MobileCardTileProps {
  entry: GroupedScannedCard;
  hasPricing?: boolean;
  onOpen?: () => void;
  onLongPress?: () => void;
}

export interface MobileCardActionsDrawerProps {
  entry: GroupedScannedCard | null;
  onClose: () => void;
}

export interface MobileCardActionsBodyProps {
  entry: GroupedScannedCard;
  onClose: () => void;
}

export interface MobileCardDetailDrawerProps {
  collectionGuid: string;
  collection: Collection | null;
  canEditCards: boolean;
  scanId: string | undefined;
  reviewMode?: boolean;
  onNavigate: (scanId: string | null) => void;
  onReviewComplete: (count: number) => void;
  onShowReviewGrid?: () => void;
  onClose: () => void;
}

export interface MobileCardDetailBodyProps {
  collectionGuid: string;
  collection: Collection | null;
  canEditCards: boolean;
  scanId: string;
  reviewMode: boolean;
  reviewSession: ReviewSession;
  onNavigate: (scanId: string | null) => void;
  onReviewComplete: (count: number) => void;
  onShowReviewGrid?: () => void;
  onClose: () => void;
}

export interface SessionLockBannerProps {
  className?: string;
}

export interface SessionLockProps {
  className?: string;
  bannerClassName?: string;
  children: ReactNode;
}

export interface JamToastOptions {
  module: number;
  binNumber?: number;
}

export interface JamToastBodyProps {
  description: string;
  dropLabel: string;
  markClearedLabel: string;
  recalibrateLabel?: string;
  onDrop: () => void;
  onMarkCleared: () => void;
  onRecalibrate?: () => void;
}

export interface ScanStatsProps {
  className?: string;
  scrollable?: boolean;
}

export interface CollapsibleStatPanelProps {
  heading: string;
  collapsedSummary: string;
  showLiveIndicator?: boolean;
  expandedStorageKey: string;
  children: ReactNode;
}

export interface CardScannerComponentProps extends CardScannerProps {
  controlsContainer?: HTMLElement | null;
  renderChrome?: (chrome: ScannerChromeContext) => ReactNode;
}

export interface ScannerChromeContext {
  status: ScannerStatus;
  secondAttemptHold: ScanSecondAttemptHoldControls | null;
  heldRepeatCard: HeldRepeatCardControls | null;
  errorMessage: string;
  isCameraActive: boolean;
  isConnected: boolean;
  isReady: boolean;
  sensorBlockedModule: number | null;
  firmwareVersion: string | null;
  hasCatchAll: boolean;
  autoFeed: boolean;
  allowDuplicates: boolean;
  isAtScanLimit: boolean;
  cameras: MediaDeviceInfo[];
  selectedCameraId: string | null;
  onPause: () => void;
  onResume: () => void;
  onScanOnce: () => void;
  onRetry: () => void;
  onResolveSensorBlocked: () => void;
  onSelectCamera: (deviceId: string) => void;
  onAutoFeedChange: (value: boolean) => void;
  onAllowDuplicatesChange: (value: boolean) => void;
  isFeeding: boolean;
  isClearingDevice: boolean;
  isResettingDevice: boolean;
  onFeed: () => void;
  onClearDevice: () => void;
  onResetDevice: () => void;
  isEmergencyStopped: boolean;
  isResettingSorter: boolean;
  onEmergencyStop: () => void;
  onResetAfterEmergencyStop: () => void;
  onStopSession: (() => void) | null;
  scansIntoPile: boolean;
  handScan: boolean;
  handScanActive: boolean;
  tracksHandScannedCards: boolean;
  lastRoutedBin: LastRoutedBin | null;
  onHandScanChange: (value: boolean) => void;
  handScanBins: boolean;
  onHandScanBinsChange: (value: boolean) => void;
  torch: CameraTorchControl;
  leds: SorterLedToggle | null;
}


export interface MobileScanControlsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chrome: ScannerChromeContext;
  canEmergencyStop: boolean;
}

export interface MobileSessionScansSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectionGuid: string | undefined;
  catalogGameKey: string | null;
  entries: SessionScanEntry[];
  collectionName: string;
}

export interface UnmatchedDiagnosticsDetailsProps {
  diagnostics: UnmatchedScanDiagnostics;
  className?: string;
}

export interface OrientedSearch {
  result: CardSearchResult;
  embedding: number[] | null;
  textResult?: CardTextSearchResult | null;
}

export interface OrientedCandidate extends OrientedSearch {
  canvas: HTMLCanvasElement;
  orientation: "upright" | "rotated";
}

export interface OrientedSearchPick extends OrientedCandidate {
  alternate: OrientedCandidate | null;
}

export interface ScanAttemptOutcome extends ScanAttemptResult {
  debugImageUrl: string;
  fullResolutionImageUrl?: string | null;
  detectedContour: CardContour | null;
  vectorizedOn: ScanVectorizeSource;
}

export interface ScanOutcome {
  card: PlayingCardWithDistance | null;
  alternativeMatches: PlayingCardWithDistance[];
  debugImageUrl: string;
  fullResolutionImageUrl?: string | null;
  detectedContour: CardContour | null;
  vectorizedOn: ScanVectorizeSource;
  matchedOrientation: ScanOrientation | null;
  matched: MatchedScanDetails | null;
  noMatch: UnmatchedScanDetails | null;
}

export interface UnmatchedRateToastProps {
  toastId: string | number;
  stationName: string | null;
  suggestOcr: boolean;
  onOpenCalibration: () => void;
  onOpenSettings: () => void;
}

export interface UnmatchedCardsInGridSetting {
  isEnabled: boolean;
  isLoading: boolean;
  setEnabled: (isEnabled: boolean) => void;
}

export interface UnmatchedCardsInGridSwitchProps {
  size?: "sm" | "default";
  className?: string;
  labelClassName?: string;
}

export interface UnmatchedCardsFilterActionsProps {
  count: number;
  onViewAll: () => void;
}

export interface UnmatchedCardsPanelProps {
  cards: UnmatchedCard[];
  total: number;
  collectionGuid?: string;
  canIdentify?: boolean;
  showsInGridToggle?: boolean;
  onRemove?: (scanId: string) => Promise<boolean>;
  onRemoveAll?: () => Promise<boolean>;
}

export interface UnmatchedCardsGridDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  openIndex: number | null;
  onOpenIndexChange: (index: number | null) => void;
  collectionGuid: string;
  canIdentify: boolean;
  onRemove?: (scanId: string) => Promise<boolean>;
  onRemoveAll?: () => Promise<boolean>;
}

export interface UnmatchedCardsBrowserProps {
  collectionGuid: string;
  openIndex: number | null;
  onOpenIndexChange: (index: number | null) => void;
  canIdentify: boolean;
  onRemove?: (scanId: string) => Promise<boolean>;
  onRemoveAll?: () => Promise<boolean>;
  onClose?: () => void;
  onEmptied?: () => void;
  className?: string;
}

export interface RetryUnmatchedCardsState {
  progress: UnmatchedRetryProgress | null;
  isRetrying: boolean;
  start: (scanIds: string[]) => Promise<void>;
  stop: () => void;
}

export interface UnmatchedCardSelectionState {
  selectedScanIds: string[];
  isSelected: (scanId: string) => boolean;
  toggle: (scanId: string) => void;
  selectMany: (scanIds: string[]) => void;
  deselectMany: (scanIds: string[]) => void;
  clear: () => void;
}

export interface UnmatchedBulkActionsInput {
  collectionGuid: string;
  selection: UnmatchedCardSelectionState;
  startRetry: (scanIds: string[]) => Promise<void>;
  removeScan: (scanId: string) => Promise<boolean>;
}

export interface UnmatchedBulkActionsState {
  isRemoving: boolean;
  isRetryDialogOpen: boolean;
  setIsRetryDialogOpen: (open: boolean) => void;
  isRemoveDialogOpen: boolean;
  setIsRemoveDialogOpen: (open: boolean) => void;
  retrySelected: () => void;
  removeSelected: () => Promise<void>;
}

export interface UnmatchedViewState {
  isOpen: boolean;
  openIndex: number | null;
  open: (index?: number | null) => void;
  setOpenIndex: (index: number | null) => void;
  close: () => void;
}

export interface UnmatchedCardDetailProps {
  collectionGuid: string;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onDone: (remainingCount: number) => void;
  canIdentify: boolean;
  onRemove?: (scanId: string) => Promise<boolean>;
}

export interface UnmatchedCardContextMenuProps {
  entry: UnmatchedCard;
  collectionGuid: string;
  isSelected?: boolean;
  onOpen: () => void;
  onToggleSelect?: () => void;
  onRetry?: (scanId: string) => void;
  onRemove?: (scanId: string) => Promise<boolean>;
  children: ReactNode;
}

export interface UnmatchedCardTileProps {
  entry: UnmatchedCard;
  onOpen: () => void;
  isSelected?: boolean;
  onToggleSelect?: (shiftKey: boolean) => void;
  className?: string;
}

export interface InlineUnmatchedCardsState {
  open: (position: number | null) => void;
  isMobileDialogOpen: boolean;
  setIsMobileDialogOpen: (open: boolean) => void;
  mobileDialogIndex: number | null;
  setMobileDialogIndex: (index: number | null) => void;
}

export interface MoreUnmatchedCardsTileProps {
  hiddenCount: number;
  onOpen: () => void;
}

export interface UnmatchedCardImageProps {
  entry: UnmatchedCard;
  className?: string;
  showsBackSide?: boolean;
}

export interface ForcedSetSubmenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ScanOptionsMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  setSubmenuOpen: boolean;
  onSetSubmenuOpenChange: (open: boolean) => void;
  duplicatesSetting?: ScanDuplicatesSetting;
}

export interface ScanLanguageChoice {
  languages: string[];
  selected: string[];
  summary: string;
  toggle: (option: string) => void;
}

export interface ScanLanguageMenuItemsProps {
  choice: ScanLanguageChoice;
}

export interface ScanOptionsSubmenuTriggerProps {
  icon: ReactNode;
  label: string;
  value: string;
}

export interface BinCorrection {
  id: string;
  scanId: string;
  cardName: string;
  currentBin?: number;
  targetBin?: number;
  pickListName?: string;
  releasedPickListName?: string;
  addedCard?: ScannedCard;
}

export interface BinCorrectionDialogProps {
  correction: BinCorrection | null;
  onMoved: (correction: BinCorrection) => void;
  onClose: () => void;
}

export interface CorrectionAutoCloseTimerProps {
  seconds: number;
  willMove: boolean;
  isPaused: boolean;
  onElapsed: () => void;
  onKeepOpen: () => void;
}

export interface BinCorrectionTileProps {
  label: string;
  bin: number | undefined;
}

export interface ByteTransport {
  kind: SerialTransportType;
  start(): void;
  write(data: Uint8Array<ArrayBuffer>): Promise<void>;
  onData(cb: (chunk: Uint8Array) => void): void;
  onDisconnect(cb: () => void): void;
  onError(cb: (error: unknown) => void): void;
  close(): Promise<void>;
  setMtu?(mtu: number): void;
}

export interface ClientDewarpResult {
  detection: CornerDetection;
  dewarpedCanvas: HTMLCanvasElement | null;
  frame: HTMLCanvasElement;
}

export interface BrowserScanOutcome {
  card: PlayingCardWithDistance | null;
  alternativeMatches: PlayingCardWithDistance[];
  debugImageUrl: string;
  capturedImageUrl: string | undefined;
  capturedBackImageUrl: string | undefined;
  vectorizedOn: ScanVectorizeSource;
  detectedContour: CardContour | null;
  matched: MatchedScanDetails | null;
  noMatch: UnmatchedScanDetails | null;
}

export interface MatchedScanPlanSource {
  scanId: string;
  scannedAt: number;
  card: PlayingCardWithDistance;
  collection: Collection;
  capturedImageUrl?: string;
  capturedBackImageUrl?: string;
  alternativeMatches?: PlayingCardWithDistance[];
  vectorizedOn?: ScanVectorizeSource;
  details?: MatchedScanDetails;
}

export interface SettledCardCapture {
  frame: HTMLCanvasElement;
  detection: CornerDetection;
  fullResolutionFrame?: HTMLCanvasElement | null;
}

export interface QueuedHandScanCard {
  settled: SettledCardCapture;
  expectsDifferentCard: boolean;
}

export interface AutoCardCaptureInput {
  stream: MediaStream | null;
  isEnabled: boolean;
  canCapture: boolean;
  getVideo: () => HTMLVideoElement | null;
  getOutlineCanvas: () => HTMLCanvasElement | null;
  onCapture: (card: QueuedHandScanCard) => void;
}

export interface AutoCardCapture {
  isDetectionUnavailable: boolean;
}

export interface CardImageSearchExtras {
  timing?: ScanTiming;
  settledCapture?: SettledCardCapture | null;
  onImageMatchBeforeText?: (outcome: ScanOutcome) => void;
  savesFullResolutionPhoto?: boolean;
  onCardLocated?: (cardContour: CardContour) => void;
  captureFullResolutionFrame?: () => HTMLCanvasElement | null;
  routesEarlyBeforeEveryScanText?: boolean;
}

export interface RunningFoilLightingCheck {
  detection: Promise<FoilDetection | null>;
  cancel: () => void;
}

export interface EarlyRoutedScan {
  scanId: string;
  scannedAt: number;
  collection: Collection;
  bin: BinConfig;
  routing: Promise<boolean>;
  feedNextCard: () => void;
}

export interface BrowserScanTimingCapture {
  timing: ScanTiming;
  finishCapture: (outcome: "ok" | "failed") => void;
}

export interface CardScannerOptions
  extends Omit<CardScannerProps, "className" | "onSearchResults" | "onNoMatch"> {
  onSearchResults?: (
    matches: PlayingCardWithDistance[],
    capturedImageUrl?: string,
    vectorizedOn?: ScanVectorizeSource,
    details?: MatchedScanDetails,
    capturedBackImageUrl?: string,
    earlyRoute?: EarlyRoutedScan,
    timing?: ScanTiming,
  ) => void;
  onNoMatch?: (
    capturedImageUrl?: string,
    vectorizedOn?: ScanVectorizeSource,
    details?: UnmatchedScanDetails,
    capturedBackImageUrl?: string,
    timing?: ScanTiming,
  ) => void;
  onRouteEarly?: (
    candidates: PlayingCardWithDistance[],
    details: MatchedScanDetails,
    timing?: ScanTiming,
  ) => EarlyRoutedScan | null;
  rotated?: boolean;
  scanRegion?: ScanRegion;
  autoCapture?: boolean;
  skipDuplicateCheck?: boolean;
  holdsHandScanRepeats?: boolean;
  tracksHandScannedCards?: boolean;
  dingsAfterEveryScan?: boolean;
  pileScope?: ScanPileScope | null;
  pausesForSecondAttempt?: boolean;
}

export interface RouteCardToBinParams {
  route: BinRoute;
  sendRoute: (
    route: BinRoute,
    options?: RouteOptions,
  ) => Promise<unknown | null>;
  toast: AppToast;
  t: TFunction;
  failedKey: string;
  cardName?: string;
  collectionGuid: string | undefined;
  deviceGuid?: string;
  isAutoFeedEnabled: () => boolean;
  isPipelinedFeedEnabled: () => boolean;
  isOverlappingRoutesEnabled?: () => boolean;
  pause: () => void;
  triggerAutoFeedAfterRoutedCard: () => Promise<void>;
  deferNextFeed?: (feedNextCard: () => Promise<void>) => void;
  onJam: (options: JamToastOptions) => void;
  onRouted?: () => void;
  feedCoordination?: RouteFeedCoordination;
}

export interface RouteFeedCoordination {
  waitForCardToLand: () => Promise<string | null>;
  beginRoute: (feedNext: boolean) => boolean;
  finishRoute: () => boolean;
}

export type OnnxExecutionProviderPreference = "webgpu" | "wasm";

export type OnnxRuntimeModule = typeof import("onnxruntime-web/wasm");

export interface OnnxRuntimeWasmPaths {
  mjs: string;
  wasm: string;
}

export interface VisionModelRunOptions {
  alwaysRunOnCpu?: boolean;
}

export interface BrowserOcrWorkerInitRequest {
  type: "init";
  detectionModel: ArrayBuffer;
  recognitionModel: ArrayBuffer;
  dictionary: ArrayBuffer;
}

export interface BrowserOcrWorkerReadRequest {
  type: "read";
  readId: number;
  gameKey: string;
  pixels: ArrayBuffer;
  width: number;
  height: number;
}

export type BrowserOcrWorkerRequest = BrowserOcrWorkerInitRequest | BrowserOcrWorkerReadRequest;

export type BrowserOcrWorkerMessage =
  | { type: "ready" }
  | { type: "init-error"; message: string }
  | { type: "result"; readId: number; readouts: OcrRegionReadouts | null }
  | { type: "read-error"; readId: number; message: string };

export interface BrowserOcrWorkerScope {
  onmessage: ((event: MessageEvent<BrowserOcrWorkerRequest>) => void) | null;
  postMessage(message: BrowserOcrWorkerMessage): void;
}

export interface PendingBrowserOcrRead {
  resolve: (readouts: OcrRegionReadouts | null) => void;
  reject: (error: Error) => void;
}

export interface DesktopVisionFeatures {
  nativeInference: boolean;
  localOcr: boolean;
}

export interface VisionModelDownloadProgress {
  receivedBytes: number;
  totalBytes: number | null;
}

export type VisionModelDownloadGroup = "recognition" | "textReading";

export interface VisionModelDownloadStatus {
  group: VisionModelDownloadGroup;
  percent: number | null;
}

export interface VisionModelOutputs {
  outputs: Record<string, Float32Array>;
  outputNames: string[];
}

export interface InferenceWorkerInitRequest {
  type: "init";
  modelBuffer: ArrayBuffer;
  executionProvider: OnnxExecutionProviderPreference;
}

export interface InferenceWorkerRunRequest {
  type: "run";
  runId: number;
  pixels: ArrayBuffer;
  width: number;
  height: number;
}

export type InferenceWorkerRequest =
  | InferenceWorkerInitRequest
  | InferenceWorkerRunRequest;

export interface InferenceWorkerReadyMessage {
  type: "ready";
  executionProvider: OnnxExecutionProviderPreference;
  webgpuFailureMessage: string | null;
}

export interface InferenceWorkerInitErrorMessage {
  type: "init-error";
  message: string;
  isWasmRuntimeError: boolean;
}

export interface InferenceWorkerResultMessage {
  type: "result";
  runId: number;
  outputs: Record<string, Float32Array>;
  outputNames: string[];
}

export interface InferenceWorkerRunErrorMessage {
  type: "run-error";
  runId: number;
  message: string;
  isWasmRuntimeError: boolean;
}

export type InferenceWorkerMessage =
  | InferenceWorkerReadyMessage
  | InferenceWorkerInitErrorMessage
  | InferenceWorkerResultMessage
  | InferenceWorkerRunErrorMessage;

export interface InferenceWorkerScope {
  onmessage: ((event: MessageEvent<InferenceWorkerRequest>) => void) | null;
  postMessage(message: InferenceWorkerMessage, transfer?: Transferable[]): void;
}

export interface PendingInferenceRun {
  resolve: (outputs: VisionModelOutputs) => void;
  reject: (error: Error) => void;
}

export interface InferenceWorkerWaiter<TWorker> {
  resolve: (worker: TWorker) => void;
  reject: (error: Error) => void;
}

export interface VideoPreviewLoopOptions {
  video: HTMLVideoElement;
  drawFrame: () => boolean;
  isForeground: () => boolean;
}

export interface VideoPreviewLoop {
  drawNow: () => void;
  stop: () => void;
}

export interface AutoFeedSerial {
  sendRequest: (
    command: object,
    timeoutMs?: number,
  ) => Promise<SerialRequestResult>;
  sendEmergencyStop: () => Promise<boolean>;
  sendNeutral: () => Promise<boolean>;
  runAfterRoutes: <T>(task: () => Promise<T>) => Promise<T>;
  supportsEmergencyStop: boolean;
  ignoreIrSensors: boolean;
}

export interface PhoneCameraCaptureOptions {
  maxCardSettleWaitMs?: number;
}

export interface PendingCapture {
  requestId: string;
  resolve: (dataUrl: string | null) => void;
  timeout: ReturnType<typeof setTimeout>;
}

export interface PhoneCameraPairingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: PhoneCameraCaptureStatus;
  pairingUrl: string | null;
  onRetry: () => void;
  onDisconnect: () => void;
}

export type ScannerConnectionState =
  | "connected"
  | "connecting"
  | "disconnected";

export interface ConnectionStatusPillProps extends ComponentProps<"button"> {
  label: string;
  accessibleLabel?: string;
  stateLabel: string;
  state: ScannerConnectionState;
  icon: ReactNode;
  "data-tour"?: string;
}

export interface ScannerStatusBarProps {
  torch: CameraTorchControl;
  isCameraActive: boolean;
  isConnected: boolean;
  autoFeed: boolean;
  allowDuplicates: boolean;
  cameras: MediaDeviceInfo[];
  documentScannerOptions: DocumentScannerOption[];
  isFlatbedSelected: boolean;
  onCalibrateFlatbed: () => void;
  isFeederSelected: boolean;
  onSetUpFeederCard: () => void;
  selectedCameraId: string | null;
  phonePairingStatus: PhoneCameraCaptureStatus;
  scanningBlocked: boolean;
  onCameraConnect?: () => void;
  onCameraDisconnect: () => void;
  onCameraSelect: (deviceId: string) => void;
  onOpenPhonePairing: () => void;
  onScannerConnect: (recentDeviceGuid?: string) => void;
  onScannerConnectBluetooth: (bluetoothDevice?: BluetoothDevice) => void;
  onScannerConnectCloud: (deviceGuid: string) => void;
  bluetoothSupported: boolean;
  onScannerDisconnect: () => void;
  onScannerRetry: () => void;
  onCalibrate: () => void;
  isReady: boolean;
  isClearingDevice: boolean;
  isResettingDevice: boolean;
  onClearDevice: () => void;
  onResetDevice: () => void;
  onAutoFeedChange: (enabled: boolean) => void;
  onAllowDuplicatesChange: (enabled: boolean) => void;
  onConnectAnotherUsb: () => void;
  onConnectAnotherBluetooth: () => void;
  onConnectAnotherCloud: (deviceGuid: string) => void;
  canConnectAnotherSorter: boolean;
  sorterLimitReason: SorterLimitReason;
  onUpgrade: () => void;
  handScan: boolean;
  onHandScanChange: (enabled: boolean) => void;
  handScanBins: boolean;
  onHandScanBinsChange: (enabled: boolean) => void;
}

export interface DebugCardSet {
  mockCards: PlayingCardWithDistance[];
  multiMatch: {
    card: PlayingCardWithDistance;
    imageUrl: string;
    alternates: PlayingCardWithDistance[];
  };
}

export interface ScanSaveOptions {
  deviceGuid?: string;
  orgId?: string | null;
  isRetry?: boolean;
  storageLocationGuid?: string;
  scannedWithSorter?: boolean;
}

export type CardSaveResult = Result<ScannedCard> & {
  scanLimitReached?: boolean;
  sorterLimitReached?: boolean;
  binLimitReached?: boolean;
  binNumber?: number;
  storageLocationUnavailable?: boolean;
};

export type UnmatchedSaveResult = Result<UnmatchedCard> & {
  binLimitReached?: boolean;
  binNumber?: number;
};

interface ScanSaveTarget {
  orgId: string | null;
  collectionGuid: string;
  deviceGuid?: string;
}

export interface CardScanSave extends ScanSaveTarget {
  record: ScannedCard;
  storageLocationGuid?: string;
  scannedWithSorter: boolean;
}

export interface UnmatchedScanSave extends ScanSaveTarget {
  record: UnmatchedCard;
}

export type PendingScanSave =
  | (CardScanSave & { kind: "card"; scanId: string; queuedAt: number })
  | (UnmatchedScanSave & {
      kind: "unmatched";
      scanId: string;
      queuedAt: number;
    });

export interface PendingScanSavesContextValue {
  saveCard: (save: CardScanSave, callbacks?: PendingScanSaveCallbacks) => Promise<CardSaveResult>;
  saveUnmatched: (
    save: UnmatchedScanSave,
    callbacks?: PendingScanSaveCallbacks,
  ) => Promise<UnmatchedSaveResult>;
  pendingCount: number;
}

export interface DeployPauseContextValue {
  reportDeployPause: (resume: () => void) => void;
}

export interface RepackCompleteDialogProps {
  binNumbers: number[] | null;
  onEmptyAll: () => Promise<void>;
  onClose: () => void;
}

export interface DeployPauseDialogProps {
  open: boolean;
  pausedCount: number;
  onResume: () => void;
  onClose: () => void;
}

export type QrScannerStatus = "starting" | "scanning" | "error";

export interface QrPairingScannerProps {
  onResult: (text: string) => void;
}

export interface HeldRepeatCardControls {
  cardName: string;
  onAdd: () => void;
}

export interface MobileScanChromeProps {
  chrome: ScannerChromeContext;
}

export interface MobileScanNoticeProps {
  title: string;
  description?: string;
  tone?: "neutral" | "warning" | "error";
  action?: ReactNode;
}

export interface MobileScanOptionsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chrome: ScannerChromeContext;
  isRunning: boolean;
  onChooseCollection: () => void;
  onChoosePreset: () => void;
  onChooseCamera: () => void;
  onTuneCamera: (() => void) | null;
}

export interface MobileCameraTuningSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canCheckPrinting: boolean;
}

export interface MobileCameraSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chrome: ScannerChromeContext;
}

export interface MobileScanOptionSheetOption {
  value: string;
  label: string;
  description?: string;
  leading?: ReactNode;
}

export interface MobileScanOptionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  options: MobileScanOptionSheetOption[];
  selectedValue?: string | null;
  emptyText?: string;
  onSelect: (value: string) => void;
  footer?: ReactNode;
}

export interface MobileScanPileTargetSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scanPile: ScanPileState;
  onOpenPile: () => void;
}

export interface ScanPileExportMenuProps {
  cards: ScanPileCard[];
  disabled: boolean;
}

export interface MobileScanPileBarProps {
  count: number;
  onOpen: () => void;
}

export interface MobileCollectionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateCollection: () => void;
}

export interface MobilePresetSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface OutlineAnimator {
  setTarget: (contour: CardContour | null) => void;
  cancel: () => void;
}

export type PiScanListener = () => void;

export interface PiScanMode {
  hostMode: boolean;
  linkedPi: PiHostSummary | null;
}

export interface LinkedPiCameraPreviewProps {
  hostGuid: string;
  alt: string;
  className?: string;
  rotated?: boolean;
  flipped?: boolean;
}

export interface RotatedCameraImageProps {
  src: string | undefined;
  alt: string;
  className?: string;
  rotated?: boolean;
  flipped?: boolean;
}

export interface PiCameraPreviewProps {
  cameraId?: string | null;
  linkedHostGuid?: string | null;
  alt: string;
  className?: string;
  rotated?: boolean;
  flipped?: boolean;
}

export type PiScanTranslate = (
  key: string,
  options?: Record<string, unknown>,
) => string;
export interface DesktopScannerControlsOptions {
  status: ScannerStatus;
  enabled: boolean;
  isConnected: boolean;
  isReady: boolean;
  autoFeed: boolean;
  isClearingDevice: boolean;
  onPause: () => void;
  onResume: () => void;
  onToggleAutoFeed: () => void;
  onClearDevice: () => void;
  flatbedScan?: FlatbedScanFlow;
}

export interface ScannerPipPreviewAction {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}

export interface DesktopPipHostSnapshot {
  container: HTMLElement | null;
  hasContent: boolean;
}

export interface ScannerPipPreviewProps {
  variant: "overlay" | "window";
  className?: string;
  onOpen: () => void;
  action: ScannerPipPreviewAction;
  controls?: ReactNode;
}

export interface DesktopPipDragState {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  moved: boolean;
}

export type ScanImageImportStatus =
  | "queued"
  | "identifying"
  | "matched"
  | "unmatched"
  | "failed";

export interface ScanImageImportItem {
  id: string;
  fileName: string;
  status: ScanImageImportStatus;
  matchedCardName?: string;
  failureMessage?: string;
}

export interface QueuedScanImage {
  file: File;
  isFromAutomaticFeeder: boolean;
  item: ScanImageImportItem;
}

export interface ScanImageImport {
  items: ScanImageImportItem[];
  isRunning: boolean;
  hasHaltedOnFailure: boolean;
  importFiles: (files: File[]) => void;
  enqueueFiles: (
    files: File[],
    options?: { isFromAutomaticFeeder?: boolean },
  ) => void;
  clear: () => void;
  stop: () => void;
}

export interface ScanImageImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scanImageImport: ScanImageImport;
  documentScan: DocumentScan;
}

export interface FeedRequestOptions {
  moduleOneIsClear?: boolean;
}

export type FeedSource = (options?: FeedRequestOptions) => Promise<SerialRequestResult>;

export interface FeedSourceOptions {
  feedsEarlyWhenModuleOneClears?: boolean;
}

export type DocumentScannerSessionBridge = Required<
  Pick<
    DesktopBridge,
    | "listDocumentScanners"
    | "openDocumentScannerSession"
    | "feedDocumentScannerCard"
    | "closeDocumentScannerSession"
  >
>;

export interface DocumentScannerSessionState {
  sessionId: string;
  cameraId: string;
}

export type DocumentScannerMode = "feeder" | "flatbed";

export interface DocumentScannerOption {
  cameraId: string;
  scanner: DesktopDocumentScanner;
  mode: DocumentScannerMode;
  hasOtherMode: boolean;
}

export interface FlatbedPlacement {
  leftMm: number;
  topMm: number;
  widthMm: number;
  heightMm: number;
}

export type FlatbedScanStep =
  | "place-card"
  | "scanning"
  | "move-card"
  | "missed-card"
  | "identifying"
  | "done";

export type FlatbedCardWaitOutcome = "arrived" | "timed-out" | "cancelled";

export interface FlatbedScanFlow {
  step: FlatbedScanStep;
  secondsLeft: number | null;
  hasSorter: boolean;
  isScanning: boolean;
  scanCard: () => void;
  rescan: () => void;
  cancelWait: () => void;
  continueAfterMissedCard: () => void;
}

export interface FlatbedScanFlowOptions {
  isEnabled: boolean;
  hasSorter: boolean;
  ignoreIrSensors: boolean;
  scannerStatus: ScannerStatus;
  readIR: () => Promise<boolean[] | null>;
  scanFlatbedCard: () => Promise<DesktopDocumentScannerFeedResult>;
  discardDocumentScannerPage: () => void;
  onCardReady: () => void;
  onScanFailed: (reason: DesktopDocumentScanErrorReason) => void;
  onModuleOneNotEmpty: () => void;
}

export interface FlatbedScanControlsProps {
  flow: FlatbedScanFlow;
  orientation: "horizontal" | "vertical";
}

export interface FlatbedScanButtonProps {
  flow: FlatbedScanFlow;
  className?: string;
}

export interface FlatbedPlacementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export type FeederCardRotationDegrees = 0 | 90 | 180 | 270;

export type FeederCardTop = "upright" | "upside-down";

export type FeederCardFeedEdge = "short" | "long";

export interface FeederCardSetup {
  sheetSide: DesktopDocumentScannerSheetSide;
  feedEdge: FeederCardFeedEdge;
  cardTop: FeederCardTop;
  savesBackPhoto?: boolean;
}

export interface FeederCardSetupTestPage {
  unrotatedPage: File;
  scannedWith: FeederCardSetup;
}

export type FeederCardSetupTestScan =
  | ({ type: "page" } & FeederCardSetupTestPage)
  | { type: "error"; reason: DesktopDocumentScanErrorReason };

export interface FeederCardSetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface FlatbedPlacementEditorProps {
  imageUrl: string;
  glassWidthMm: number;
  glassHeightMm: number;
  placement: FlatbedPlacement | null;
  onPlacementChange: (placement: FlatbedPlacement) => void;
}

export interface FlatbedPlacementFieldsProps {
  glassWidthMm: number;
  glassHeightMm: number;
  placement: FlatbedPlacement | null;
  onPlacementChange: (placement: FlatbedPlacement) => void;
}

export interface FlatbedPreview {
  imageUrl: string;
  file: File;
  glassWidthMm: number;
  glassHeightMm: number;
}

export interface DeferredScanPublication {
  defer: (publish: () => void) => void;
  flush: () => void;
}

export interface DocumentScannerFeedParams {
  feedDocumentScannerCard: () => Promise<DesktopDocumentScannerFeedResult>;
  readIR: () => Promise<boolean[] | null>;
  ignoreIrSensors: boolean;
  describeScannerError: (reason: DesktopDocumentScanErrorReason) => string;
  deliverCardWithSorterFeeder?: () => Promise<SerialRequestResult>;
  onFlatbedPageScanned: () => void;
  cardDidNotArriveMessage: string;
  moduleOneNotEmptyMessage: string;
  moduleOneIsClear?: boolean;
  identifiesBeforeCardLands?: boolean;
  onCardArrivalPending?: (arrival: Promise<string | null>) => void;
  onCardLanding?: (landing: Promise<boolean>) => void;
}

export interface StandaloneDocumentFeederOptions {
  isEnabled: boolean;
  isAutoFeedEnabled: boolean;
  scannerStatus: ScannerStatus;
  feedDocumentScannerCard: () => Promise<DesktopDocumentScannerFeedResult>;
  prefetchDocumentScannerCard?: () => void;
  discardPrefetchedDocumentScannerCard?: () => void;
  discardDocumentScannerPage: () => void;
  onCardReady: () => void;
  onHopperEmpty: () => void;
  onFeedFailed: (reason: DesktopDocumentScanErrorReason) => void;
}

export interface FeederCapture {
  result: DesktopDocumentScannerFeedResult;
  pages: DocumentScannerPages | null;
}

export type DocumentScanBridge = Required<
  Pick<
    DesktopBridge,
    | "listDocumentScanners"
    | "getDocumentScanFolder"
    | "chooseDocumentScanFolder"
    | "startDocumentScan"
    | "stopDocumentScan"
    | "onDocumentScanEvent"
  >
>;

export type DocumentScanErrorReason =
  | DesktopDocumentScanErrorReason
  | "start_failed";

export interface DocumentScanError {
  reason: DocumentScanErrorReason;
  message?: string;
}

export interface ActiveDocumentScanState extends DesktopDocumentScanRequest {
  sourceLabel: string;
}

export interface DocumentScan {
  isSupported: boolean;
  isLoadingScanners: boolean;
  isRefreshingScanners: boolean;
  isScannerHelperInstalled: boolean;
  scanners: DesktopDocumentScanner[];
  selectedScanner: DesktopDocumentScanner | null;
  selectScanner: (scannerKey: string) => void;
  refreshScanners: () => void;
  folderPath: string | null;
  chooseFolder: () => void;
  startScannerScan: () => void;
  startFolderWatch: () => void;
  stopScan: () => void;
  activeScan: ActiveDocumentScanState | null;
  isStopping: boolean;
  scanError: DocumentScanError | null;
}

export interface DocumentScanPanelProps {
  documentScan: DocumentScan;
  isImportRunning: boolean;
}

export interface ScanImageImportRowProps {
  item: ScanImageImportItem;
  isRunning: boolean;
}

export type ContourCornerName = keyof CardContour;

export interface ScanPageEdgeLine {
  point: Point;
  direction: Point;
}

export interface ScanPagePixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface ScanImageRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ScanImagePadding = "solidColor" | "repeatedEdgePixels";

export interface ScanImageCanvas {
  canvas: HTMLCanvasElement;
  imageContour: CardContour;
  cardContour?: CardContour;
  cardContourOnPage?: CardContour;
  otherSideMirrorAxis?: ScanPageMirrorAxis;
}

export interface ScanPageOtherSideImage {
  imageUrl: string | undefined;
  mirrorAxis?: ScanPageMirrorAxis;
}

export type ScanPageMirrorAxis = "horizontal" | "vertical";

export interface StraightCardCrop {
  center: Point;
  angleRadians: number;
  width: number;
  height: number;
}

export interface ScanPageOtherSideCard {
  cardOnPage: CardContour;
  mirrorAxis: ScanPageMirrorAxis;
}

export interface MoveCardsToCollectionInput {
  sourceCollectionGuid: string;
  targetCollectionGuid: string;
  scanIds: string[];
}

export interface PersistedScanSettingsState {
  settings: PersistedScanSettings;
  settingsRef: RefObject<PersistedScanSettings>;
  setFoilType: (foilType: string | null) => void;
  setPreferredSetCodes: (preferredSetCodes: string[]) => void;
  setCondition: (condition: CardCondition, cardmarketCondition?: CardmarketCondition | null) => void;
  setPreferredSetCodesAfterCollectionSwitch: (setCodes: string[]) => void;
}

export interface PiScanSettingsOptions {
  collectionGuid: string | undefined;
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  setCondition?: (value: CardCondition, cardmarketCondition?: CardmarketCondition | null) => void;
  foilType: string | null;
  preferredSetCodes: string[];
  setFoilType: (value: string | null) => void;
  setPreferredSetCodes: (value: string[]) => void;
}

export type QuarterTurns = 0 | 1 | 2 | 3;

export interface ScanPlacement {
  scanId: string;
  collectionName: string;
  binNumber: number | null;
}

export interface DocumentScanArchiveBridge {
  getDocumentScanArchiveFolder: () => Promise<string | null>;
  chooseDocumentScanArchiveFolder: () => Promise<string | null>;
  clearDocumentScanArchiveFolder: () => Promise<void>;
  archiveDocumentScan: (
    request: DesktopDocumentScanArchiveRequest,
  ) => Promise<void>;
}

export interface DocumentScanArchiveImages {
  cardName: string | null;
  frontImageUrl: string | undefined;
  backImageUrl: string | undefined;
}

export interface ConnectBluetoothOptions {
  skipAutoTest?: boolean;
  bluetoothDevice?: BluetoothDevice;
}

export interface ReconnectableRecentSorter extends RecentSorter {
  bluetoothDevice: BluetoothDevice | null;
  canReconnectOverUsb: boolean;
}

export interface RecentSorterMenuItemsProps {
  onConnectBluetooth: (bluetoothDevice?: BluetoothDevice) => void;
  onConnectUsb: (recentDeviceGuid?: string) => void;
  disabled?: boolean;
}

export interface MobileRecentSortersProps {
  disabled: boolean;
  connectingId: string | null;
  onConnect: (sorter: ReconnectableRecentSorter) => void;
}

export type ScanGiftWrapVariant = "tile" | "thumbnail";

export type ScanGiftWrapPhase = "wrapped" | "unwrapping" | "highlight";

export interface ScanGiftWrapProps {
  reveal: ScanGiftReveal;
  variant: ScanGiftWrapVariant;
}

export interface ThemedScanGiftWrapProps extends ScanGiftWrapProps {
  revealTheme: ScanGiftRevealTheme;
}

export interface ScanGiftWrapPaperProps {
  revealTheme: ScanGiftRevealTheme;
  variant: ScanGiftWrapVariant;
  phase: ScanGiftWrapPhase;
}

export interface ScanGiftWrapHalfProps extends ScanGiftWrapPaperProps {
  side: "left" | "right";
}

export interface ScanGiftSparkleBurstProps {
  sparkle: PixelSprite;
  variant: ScanGiftWrapVariant;
}

export interface MonitorCardPages {
  isRefreshing: boolean;
  entries: GroupedScannedCard[];
  firstPage: CollectionCardsPage | undefined;
  isFirstPagePending: boolean;
  isLoadingMoreCards: boolean;
}

export interface SorterLedToggle {
  isOn: boolean;
  toggle: () => void;
}

export interface SorterLedControl {
  isOn: boolean;
  toggle: SorterLedToggle | null;
  lightBeforeFirstFeed: () => Promise<void>;
  resync: () => void;
}

export interface AppliedSorterLedState {
  isOn: boolean;
  brightness: number;
}

export type LocalVisionKind = "recognition" | "textReading" | "browserTextReading";

export interface LocalVisionFallbackEvent {
  kind: LocalVisionKind;
  isPermanent: boolean;
}

export interface LocalVisionRecovery {
  isAvailable: () => boolean;
  recordSuccess: () => void;
  recordFailure: () => void;
  stop: () => void;
}

export interface ConnectSorterButtonsProps {
  onConnectUsb: (recentDeviceGuid?: string) => void;
  onConnectBluetooth: (bluetoothDevice?: BluetoothDevice) => void;
  onConnectCloud: (deviceGuid: string) => void;
  offersOtherConnections: boolean;
}

export interface CameraOptions {
  cameras: MediaDeviceInfo[];
  activeCameraId: string | null;
}

export interface CameraOverlayControlsProps extends CameraOptions {
  torch: CameraTorchControl;
  onSelectCamera: (cameraId: string) => void;
}

export interface TorchButtonProps {
  torch: CameraTorchControl;
  size?: "xl";
  variant?: "outline" | "secondary";
  className?: string;
}
