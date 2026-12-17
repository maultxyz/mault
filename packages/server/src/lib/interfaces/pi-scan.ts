import type {
  CollectionCopyCounter,
  PickList,
  ModuleConfig,
  FeederCalibration,
  ServoCalibration,
  FoilNudgeFirmwareLimits,
  ScanRemovalEntry,
  SoundRule,
  LedRule,
  LedRuleEvent,
  CardCondition,
  ResolvedCardSearchMatches,
  BinConfig,
  BinRoute,
  BinSet,
  FieldMeta,
  OcrDiagnostics,
  PiScanSessionActivity,
  PiScanPendingSave,
  PiScanSessionPhase,
  PiScanSessionSight,
  PiScanSessionStartBody,
  PiScanSessionStartCode,
  PiScanSessionState,
  ScanDetectionDiagnostics,
  ScanMatchSource,
  ScanRegion,
  StampDetection,
  PrintedFoilMarkerDetection,
} from "@magic-vault/shared";
import type { CardMatchSearchResult } from "./card-search";
import type { SorterLink } from "../pi-scan/sorter-link";

export interface PiScanMachineSource {
  state: PiScanSessionState;
  context: PiScanRunContext | null;
  cameraId: string | null;
  jwtClaims: string;
}

export interface PiScanBinCard {
  binNumber?: number | null;
  scannedAt: number;
  unsaved?: boolean;
  capacityOnly?: boolean;
  card: object;
}

export interface PiScanSorterConfiguration {
  channelOffset: number;
  moduleCalibrations: ModuleConfig[];
  feederCalibration: FeederCalibration | null;
}

export interface PiScanRunContext extends PiScanSorterConfiguration {
  nudgeCalibration: ServoCalibration | null;
  soundRules: SoundRule[];
  ledRules: LedRule[];
  hardwareId: string;
  collectionId: number;
  collectionName: string;
  gameId: number | null;
  gameKey: string | null;
  sortsByGame: boolean;
  gameName: string | undefined;
  lang: string;
  deviceGuid: string;
  moduleCount: number;
  region: ScanRegion;
  settleMs: number;
  feedRetryCount: number;
  pipelinedFeed: boolean;
  ledBrightness: number | null;
  sorterLedControls?: boolean;
  lightsLedsWhileScanning?: boolean;
  savesFullResolutionScanPhotos?: boolean;
  secondAttempt?: import("@magic-vault/shared").ScanSecondAttemptSettings | null;
  checkBothOrientations: boolean;
  flipCamera: boolean;
  matchesNeeded: number;
  matchAllLanguages: boolean;
  ocrEnabled: boolean;
  foilDetectionEnabled: boolean;
  foilLightingCheckEnabled: boolean;
  isFoilStarDetectionEnabled: boolean;
  highAccuracyScans: boolean;
  cardThickness: number | null;
  fieldDefinitions: FieldMeta[];
  foilTypes: string[];
  gameGuid: string | null;
  set: BinSet;
  configs: BinConfig[];
  pickConfigs: BinConfig[];
  routes: BinRoute[];
  heights: Map<number, number>;
  counts: Map<number, number>;
  storageBatchStarts: Map<number, number[]>;
  contents: PiScanBinCard[];
  collectionCopies?: CollectionCopyCounter | null;
}

export interface PiScanLive {
  emergencyStopMessage: string | null;
  controllerId?: string;
  cameraId?: string;
  port?: import("./pi-serial").SorterPort;
  pendingSave: PiScanPendingSave | null;
  configurationVersion: number;
  allowDuplicates: boolean;
  lastCardId: string | null;
  lastScannedCardBinNumber: number | null;
  storageBatchStartBins: Set<number>;
  lastMatchedOrientation: "upright" | "rotated" | null;
  sharpnessBaseline: import("@magic-vault/shared").SharpnessBaseline;
  removalEnabled: boolean;
  removalBinNumber: number | null;
  removalEntries: ScanRemovalEntry[];
  removalBusy: boolean;
  soundEvents: { id: string; clipGuid: string; at: number }[];
  nudgeLimits: FoilNudgeFirmwareLimits | null;
  ledsOn: boolean;
  ledManualOverride: boolean | null;
  pendingLedEvent: LedRuleEvent | null;
  nudgeCalibration: ServoCalibration | null;
  secondAttemptHold: import("@magic-vault/shared").PiScanSecondAttemptHold | null;
  secondAttemptChoice: import("@magic-vault/shared").PiScanResumeBody["secondAttempt"] | null;
  phase: PiScanSessionPhase;
  orgId: string;
  userId: string;
  jwtClaims: string;
  collectionGuid: string;
  message: string | null;
  cardsScanned: number;
  activity: PiScanSessionActivity | null;
  current: PiScanSessionSight | null;
  lastCard: PiScanSessionSight | null;
  condition: CardCondition;
  foilType: string | null;
  preferredSetCodes: string[];
  autoFeed: boolean;
  feedRequested: boolean;
  cardInFlight: boolean;
  routedCardMustLeaveModuleOneBeforeFeed: boolean;
  startedAt: number;
  pausedMs: number;
  pauseStartedAt: number | null;
  pauseRequested: boolean;
  refreshRequested: boolean;
  stopRequested: boolean;
  handedOff: boolean;
  locked: boolean;
  portHeld: boolean;
  context: PiScanRunContext | null;
  link: SorterLink | null;
  done: Promise<void>;
  resolveDone: () => void;
}

export interface PiScanFrameMatch {
  image: Buffer;
  fullResolutionPhoto?: Buffer | null;
  orientation: "upright" | "rotated";
  result: CardMatchSearchResult;
  resolved: ResolvedCardSearchMatches;
  embedding: number[] | null;
  ocr: OcrDiagnostics | null;
  matchedBy: ScanMatchSource;
  lowConfidenceFromOcr: boolean;
  detection: ScanDetectionDiagnostics;
  stampDetection: StampDetection | null;
  printedFoilMarker: PrintedFoilMarkerDetection | null;
  cardContour?: import("@magic-vault/shared").CardContour;
  foilDetection: import("@magic-vault/shared").FoilDetection | null;
  foilLighting?: import("@magic-vault/shared").FoilLightingCheck | null;
}

export interface PiScanPrefetchedCard {
  frame: Buffer;
  match: PiScanFrameMatch | null;
  matchInputsKey: string;
}

export interface PiScanPipelineOptions {
  enabled: () => boolean;
  onFed: (reply: Record<string, unknown>) => void;
}

export type PiScanActionActor = Pick<PiScanStartInput, "orgId" | "userId" | "jwtClaims">;

export interface PiScanStartInput {
  orgId: string;
  userId: string;
  jwtClaims: string;
  body: PiScanSessionStartBody;
}

export type PiScanStartResult =
  | { ok: true; state: PiScanSessionState }
  | {
      ok: false;
      status: 400 | 409;
      code: PiScanSessionStartCode;
      message: string;
    };

export interface PiScanRouteJson {
  success?: boolean;
  message?: string;
  data?: { pickList?: PickList | null };
}

export type PiScanRecoveryState = Pick<
  PiScanLive,
  | "phase"
  | "pauseRequested"
  | "stopRequested"
  | "refreshRequested"
  | "context"
  | "message"
>;

export interface PendingPiScanSave {
  orgId: string;
  userId: string;
  collectionGuid: string;
  kind: "cards" | "unmatched";
  body: { scanId: string; [key: string]: unknown };
  queuedAt: number;
}

export interface PiScanSaveOptions {
  userId: string;
  stopping: () => boolean;
}

export interface PiScanSaveResult {
  success: boolean;
  message: string;
  status?: number;
}

export type SendPendingPiScanSave = (
  save: PendingPiScanSave,
  isRetry: boolean,
) => Promise<PiScanSaveResult>;

export interface PiScanIdentification {
  matched: PiScanFrameMatch;
  attempts: import("@magic-vault/shared").ScanAttemptDiagnostic[];
  card: import("@magic-vault/shared").PlayingCardWithDistance | null;
}

export interface PiScanEarlyRoute {
  scanId: string;
  scannedAt: number;
  bin: BinConfig;
  routing: Promise<void>;
}

export interface PiScanWorkflowPorts {
  capture(): Promise<Buffer>;
  readControl(frame: Buffer): Promise<string | null>;
  applyControl(
    command: import("@magic-vault/shared").ScannerControlCommand | null,
  ): Promise<void>;
  identify(
    frame: Buffer,
    offerEarlyRoute: (provisional: PiScanIdentification) => void,
  ): Promise<PiScanIdentification>;
  routeEarly(provisional: PiScanIdentification): boolean;
  removal(outcome: PiScanIdentification): Promise<void>;
  nudge(
    outcome: PiScanIdentification,
  ): Promise<import("@magic-vault/shared").FoilDetection | null>;
  checkLighting(
    outcome: PiScanIdentification,
  ): Promise<import("@magic-vault/shared").FoilLightingOutcome | null>;
  matched(outcome: PiScanIdentification): Promise<void>;
  unmatched(outcome: PiScanIdentification): Promise<void>;
  holdDuplicate(): void;
  holdForSecondAttempt(
    outcome: PiScanIdentification,
    reason: import("@magic-vault/shared").ScanSecondAttemptReason,
  ): Promise<import("@magic-vault/shared").ScanSecondAttemptChoice>;
  checkpoint(): Promise<boolean>;
}

export type PiScanRemovalQueue = Pick<
  PiScanLive,
  "removalBusy" | "removalEntries"
>;

export interface GrabSettledCameraFrameOptions {
  cameraId?: string;
  minimumWaitMs?: number;
  grab?: () => Promise<Buffer>;
  pause?: (ms: number) => Promise<void>;
  now?: () => number;
}
