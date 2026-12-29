import type { FirmwareLedState, FirmwareLedUpdate } from "./firmware.interface";
import type { FoilDetection } from "./foil-detection.interface";
import type {
  FoilColorShiftMap,
  FoilLightingDetectionSettings,
  FoilLightingKey,
  FoilLightingSingleLedKey,
  FoilLightingTiming,
} from "./foil-lighting.interface";
import type { RgbaImage } from "./vision-model.interface";

export interface FoilLightingCheckNeed {
  forceFoilType?: string | null;
  foilOnlyFoilType?: string | null;
  hasNoFoilPrinting?: boolean;
  isFoilAlreadyDetected?: boolean;
}

export interface FoilLightingCaptureAdapter {
  readLedStates: () => Promise<FirmwareLedState[][]>;
  sendLedUpdate: (update: FirmwareLedUpdate) => Promise<void>;
  captureCard: (isSettlingProbe?: boolean) => Promise<RgbaImage | null>;
  delay: (ms: number) => Promise<void>;
  isActive?: () => boolean;
  scanLightingAfterDetection?: () => FirmwareLedUpdate[] | null;
  applyDetectionCameraExposure?: () => Promise<void>;
  restoreScanCameraExposure?: () => Promise<void>;
  onLightingChange?: (lighting: FoilLightingKey) => void;
}

export interface CaptureFoilLightingCardsInput extends FoilLightingCaptureAdapter {
  litLedKeys: readonly FoilLightingSingleLedKey[];
  framesPerLed?: number;
}

export interface WaitUntilPictureIsStillInput {
  captureFrame: () => Promise<RgbaImage | null>;
  waitMs: (durationMs: number) => Promise<void>;
}

export interface FoilLightingCardCaptures {
  unlitPixels: Float32Array;
  litPixelsBySingleLed: Float32Array[];
  timing: FoilLightingTiming;
}

export interface ScanFoilLightingInput
  extends FoilLightingCheckNeed,
    FoilLightingCaptureAdapter {
  gameKey: string | null | undefined;
  isReady: boolean;
  firmwareVersion: string | null | undefined;
  isCameraExposureLocked: boolean;
  detectionSettings?: FoilLightingDetectionSettings;
  measuresFinishRegions?: boolean;
  checksUncertainReadings?: boolean;
  onColorShiftMap?: (map: FoilColorShiftMap) => void;
}

export type ScanFoilLightingResult = FoilDetection | null;
