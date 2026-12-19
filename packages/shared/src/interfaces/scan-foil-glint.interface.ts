import type { FirmwareLedState, FirmwareLedUpdate } from "./firmware.interface";
import type { FoilDetection } from "./foil-detection.interface";
import type {
  FoilGlintDetectionSettings,
  FoilGlintKey,
  FoilGlintSingleLedKey,
} from "./foil-glint.interface";
import type { RgbaImage } from "./vision-model.interface";

export interface FoilGlintCheckNeed {
  forceFoilType?: string | null;
  foilOnlyFoilType?: string | null;
  hasNoFoilPrinting?: boolean;
  isFoilAlreadyDetected?: boolean;
}

export interface FoilGlintCaptureAdapter {
  readLedStates: () => Promise<FirmwareLedState[][]>;
  sendLedUpdate: (update: FirmwareLedUpdate) => Promise<void>;
  captureCard: () => Promise<RgbaImage | null>;
  delay: (ms: number) => Promise<void>;
  isActive?: () => boolean;
  scanLightingAfterDetection?: () => FirmwareLedUpdate[] | null;
  applyDetectionCameraExposure?: () => Promise<void>;
  restoreScanCameraExposure?: () => Promise<void>;
  onLightingChange?: (lighting: FoilGlintKey) => void;
}

export interface CaptureFoilGlintCardsInput extends FoilGlintCaptureAdapter {
  litLedKeys: readonly FoilGlintSingleLedKey[];
}

export interface FoilGlintCardCaptures {
  unlit: RgbaImage;
  litBySingleLed: RgbaImage[];
}

export interface ScanFoilGlintInput
  extends FoilGlintCheckNeed,
    FoilGlintCaptureAdapter {
  gameKey: string | null | undefined;
  isReady: boolean;
  firmwareVersion: string | null | undefined;
  isCameraExposureLocked: boolean;
  detectionSettings?: FoilGlintDetectionSettings;
}

export type ScanFoilGlintResult = FoilDetection | null;
