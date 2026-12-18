import type { CardMarketplaceListings } from "./marketplaces.interface";
import type { StampDetection } from "./card-stamps.interface";
import type { PrintedFoilMarkerDetection } from "./printed-foil-marker.interface";
import type { PrintingMarkMatch } from "./printing-regions.interface";
import type {
  CardSearchDiagnostics,
  SearchNoMatchReason,
} from "./api.interface";
import type { PlayingCardWithDistance } from "./card.interface";
import type { CardCondition } from "./card-condition.interface";
import type { FoilDetection } from "./foil-detection.interface";
import type { FoilLightingCheck, FoilLightingOutcome } from "./foil-lighting.interface";
import type { PrintedFoilMarker } from "./printed-foil-marker.interface";
import type { RgbaImage } from "./vision-model.interface";
import type { OcrDiagnostics } from "./ocr-region.interface";
import type { ScannerControlCommand } from "./scanner-control-code.interface";
import type { CardStorageLocation } from "./storage-locations.interface";

export interface Point {
  x: number;
  y: number;
}

export interface CardContour {
  topLeft: Point;
  topRight: Point;
  bottomRight: Point;
  bottomLeft: Point;
}

export interface OutlineAnimationState {
  contour: CardContour | null;
  opacity: number;
}

export type CornerRejectReason =
  | "not_present"
  | "unusable_quad"
  | "implausible_outline";

export interface CornerDetection {
  cardPresent: boolean;
  confidence: number;
  sharpness: number | null;
  contour: CardContour | null;
  rejectReason?: CornerRejectReason;
}

export interface ScanRegion {
  coverage: number;
  offsetX: number; // -0.5 to 0.5
  offsetY: number; // -0.5 to 0.5
}

export interface DetectionResult {
  detected: boolean;
  contour: CardContour | null;
  confidence: number;
  sharpness?: number;
}

export type ScannerStatus =
  | "initializing"
  | "requesting-camera"
  | "scanning"
  | "paused"
  | "captured"
  | "duplicate"
  | "no-match"
  | "settling"
  | "searching"
  | "error";

export interface FoilGlintCheck {
  isNeededFor: (
    card: PlayingCardWithDistance,
    printedFoilMarker?: Pick<PrintedFoilMarkerDetection, "marker"> | null,
  ) => boolean;
  run: (
    captureCard: () => Promise<RgbaImage | null>,
    isActive?: () => boolean,
  ) => Promise<FoilDetection | null>;
}

export type CheckFoilByNudge = (
  card: PlayingCardWithDistance,
  captureAfterNudge: () => Promise<RgbaImage | null>,
  before: RgbaImage,
  isActive?: () => boolean,
) => Promise<FoilDetection | null>;

export type CheckFoilByLighting = (
  captureUnderLighting: () => Promise<RgbaImage | null>,
  allLit: RgbaImage,
  printedFoilMarker: PrintedFoilMarker | null,
  isActive?: () => boolean,
) => Promise<FoilLightingOutcome | null>;

export interface CardScannerProps {
  onSearchResults?: (
    matches: PlayingCardWithDistance[],
    capturedImageUrl?: string,
    vectorizedOn?: ScanVectorizeSource,
    details?: MatchedScanDetails,
    capturedBackImageUrl?: string,
  ) => void;
  onNoMatch?: (
    capturedImageUrl?: string,
    vectorizedOn?: ScanVectorizeSource,
    details?: UnmatchedScanDetails,
    capturedBackImageUrl?: string,
  ) => void;
  onControlCode?: (command: ScannerControlCommand | null) => void;
  isRemoval?: () => boolean;
  onRemoval?: (matches: PlayingCardWithDistance[]) => void;
  checkFoilByNudge?: CheckFoilByNudge;
  checkFoilByLighting?: CheckFoilByLighting;
  foilGlintCheck?: FoilGlintCheck;
  onManualAdd?: () => void;
  onError?: (error: string) => void;
  className?: string;
  compact?: boolean;
  controlsPosition?: "bottom" | "side";
}

export type ScanVectorizeSource = "server" | "web";

export interface ScannedCard {
  scanId: string;
  card: PlayingCardWithDistance;
  scannedAt: number;
  binNumber?: number;
  isBinEmptied?: boolean;
  capturedImageUrl?: string;
  capturedBackImageUrl?: string;
  alternativeMatches?: PlayingCardWithDistance[];
  alternativeMatchCount?: number;
  isFoil?: boolean;
  foilType?: string;
  stamp?: string;
  condition?: CardCondition;
  language?: string;
  isDownloaded?: boolean;
  marketplaceListings?: CardMarketplaceListings;
  isReadyToList?: boolean;
  corrected?: boolean;
  lowConfidenceMatch?: boolean;
  routeReason?: import("./scan-route-reason.interface").ScanRouteReason;
  reviewed?: boolean;
  autoReviewed?: boolean;
  storageLocation?: CardStorageLocation;
  vectorizedOn?: ScanVectorizeSource;
  diagnostics?: MatchedScanDiagnostics;
}

export type UnmatchedReason =
  | SearchNoMatchReason
  | "no_consensus"
  | "lookup_failed";

export interface ScanDetectionDiagnostics {
  cardDetected: boolean;
  sharpness: number | null;
  confidence: number | null;
  fallbackReason: string | null;
}

export interface ScanAttemptDiagnostic {
  reason: UnmatchedReason | null;
  cardId: string | null;
  cardName: string | null;
  distance: number | null;
}

export interface UnmatchedScanDiagnostics {
  reason: UnmatchedReason;
  search: Omit<CardSearchDiagnostics, "embedding"> | null;
  detection: ScanDetectionDiagnostics;
  orientation: "upright" | "rotated";
  matchesNeeded: number;
  attempts: ScanAttemptDiagnostic[];
  lookupFailedCardIds?: string[];
  ocr?: OcrDiagnostics | null;
}

export type ScanMatchSource = "embedding" | "ocr";

export interface MatchCandidateDiagnostic {
  cardId: string;
  name: string | null;
  distance: number;
  confidence: number;
}

export interface MatchedScanDiagnostics {
  matchedBy: ScanMatchSource;
  vectorizedOn: ScanVectorizeSource;
  detection: ScanDetectionDiagnostics;
  orientation: "upright" | "rotated";
  matchesNeeded: number;
  attempts: ScanAttemptDiagnostic[];
  candidates: MatchCandidateDiagnostic[];
  ocr: OcrDiagnostics | null;
  foilDetection?: FoilDetection | null;
  foilLighting?: FoilLightingCheck | null;
  stampDetection?: StampDetection | null;
  printedFoilMarker?: PrintedFoilMarkerDetection | null;
  printingMarks?: PrintingMarkMatch | null;
}

export interface MatchedScanDetails {
  lowConfidenceMatch: boolean;
  diagnostics: MatchedScanDiagnostics;
}

export interface UnmatchedScanDetails {
  diagnostics: UnmatchedScanDiagnostics;
  embedding: number[] | null;
}

export interface UnmatchedCard {
  scanId: string;
  capturedImageUrl?: string;
  capturedBackImageUrl?: string;
  scannedAt: number;
  binNumber?: number;
  vectorizedOn?: ScanVectorizeSource;
  diagnostics?: UnmatchedScanDiagnostics;
  embedding?: number[];
}

export interface UnmatchedCardsPage {
  cards: UnmatchedCard[];
  total: number;
}

export interface ScanSavePickListUpdate {
  binGuid: string;
  name: string;
  setCode?: string;
  collectorNumber?: string;
  isFoil?: boolean;
  delta: 1;
}

export interface ScanSaveRequestFields {
  pickListUpdate?: ScanSavePickListUpdate;
  deviceGuid?: string;
  isRetry?: boolean;
  storageLocationGuid?: string;
  startsStorageBatch?: boolean;
  scannedWithSorter?: boolean;
}

export type ScanDestination =
  | { kind: "storage"; storageLocationGuid: string | null }
  | { kind: "sort" };

export interface SortOnlyScanRequest {
  scanId: string;
  card: PlayingCardWithDistance;
  scannedAt: number;
  hasAlternatives: boolean;
  vectorizedOn?: ScanVectorizeSource;
  deviceGuid?: string;
}

export interface ActiveScanningStats {
  scanners: number;
  sessions: number;
  orgs: number;
  connectedSorters: number;
  recentScans: number;
  windowMinutes: number;
}

export interface ActiveScanSession {
  collectionGuid: string;
  collectionName: string | null;
  gameName: string | null;
  orgId: string;
  orgName: string | null;
  userId: string;
  displayName: string;
  startedAt: string;
  lastActivityAt: string;
  scansThisSession: number;
}

export interface ScanOriginUser {
  userId: string;
  name: string;
}

export interface ScanOriginDevice {
  guid: string;
  name: string;
  isDeleted: boolean;
}

export interface CardScanOrigin {
  scannedBy: ScanOriginUser | null;
  device: ScanOriginDevice | null;
  scannedAt?: string;
}
