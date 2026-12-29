import type {
  CardSearchEmbeddings,
  CollectionCopyCountsResponse,
  PiScanPendingSave,
  PiScanSessionStartCode,
  PrintingMarkScanGrids,
  ScanGiftRevealScan,
} from "@magic-vault/shared";
import type { ClientPrintingMarks, CollectionMatchScope } from "./card-search";
import type { PiScanRunContext } from "./pi-scan";

export type ScanHostContextPayload = Omit<
  PiScanRunContext,
  "heights" | "counts" | "storageBatchStarts" | "collectionCopies"
> & {
  collectionCopyCounts?: CollectionCopyCountsResponse | null;
  heights: [number, number][];
  counts: [number, number][];
  storageBatchStarts?: [number, number[]][];
};

export interface ScanHostContextFeatures {
  isSorterLedsEnabled: boolean;
  isSorterLedControlsEnabled: boolean;
  isLedRulesEnabled: boolean;
  isSoundAndLightRulesEnabled: boolean;
  isCollectionCopyRulesEnabled: boolean;
  isSetCompletionEnabled: boolean;
  isCardLanguageRulesEnabled: boolean;
  isFullResolutionScanPhotosEnabled: boolean;
  isScanSecondAttemptEnabled: boolean;
  isYugiohEditionDetectionEnabled: boolean;
  isOverlappingRoutesEnabled: boolean;
  isToFSensorCalibrationEnabled?: boolean;
}

export interface ScanHostContextRequest {
  collectionGuid: string;
  hardwareId: string;
}

export interface ScanHostApplyTargetRequest extends ScanHostContextRequest {
  presetGuid?: string | null;
  activatesCollection: boolean;
}

export interface ScanHostMatchRequest {
  scopes: CollectionMatchScope[];
  primaryGameKey: string;
  embeddings: CardSearchEmbeddings;
  preferredSetCodes: string[];
  printingMarkGrids: PrintingMarkScanGrids | null;
  printedLanguageCode: boolean | null;
  playPokemonStamp?: boolean | null;
  gameOnly?: boolean;
}

export interface ScanHostOcrRequest extends Partial<ClientPrintingMarks> {
  scope: CollectionMatchScope;
  tagsGame: boolean;
  imageBase64: string;
  embedding: number[];
  preferredSetCodes: string[];
}

export interface ScanHostLockRequest {
  collectionGuid: string;
}

export interface ScanHostGiftRevealRequest {
  collectionGuid: string;
  record: ScanGiftRevealScan;
}

export type ScanHostPendingSaveRequest = PiScanPendingSave;

export interface ScanHostErrorBody {
  success: false;
  message: string;
  code?: PiScanSessionStartCode;
}
