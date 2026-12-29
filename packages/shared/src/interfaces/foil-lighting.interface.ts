import type {
  FOIL_COLOR_SHIFT_METHODS,
  FOIL_LIGHTING_KEYS,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
} from "../constants/foil-lighting.constant";
import type { ScanOrientation } from "./scan-identify.interface";

export type FoilLightingKey = (typeof FOIL_LIGHTING_KEYS)[number];
export type FoilLightingSingleLedKey =
  (typeof FOIL_LIGHTING_SINGLE_LED_KEYS)[number];

export type FoilColorShiftMethod = (typeof FOIL_COLOR_SHIFT_METHODS)[number];

export interface FoilLightingDetectionSettings {
  litLedKeys: FoilLightingSingleLedKey[];
  colorShiftThreshold: number;
  cameraExposure?: number;
  framesPerLed?: number;
  colorShiftMethod?: FoilColorShiftMethod;
  readingSpread?: number;
}

export type FoilLightingSettingsByGameKey = Record<
  string,
  FoilLightingDetectionSettings
>;

export interface SorterFoilLightingSettings {
  foilLightingSettings?: FoilLightingDetectionSettings | null;
  foilLightingSettingsByGameKey?: FoilLightingSettingsByGameKey;
}

export type FoilColorShiftByLedPair = (number | null)[];

export interface FoilLightingCardProfile {
  colorShiftByLedPair: FoilColorShiftByLedPair;
  colorShiftByMethod?: Partial<
    Record<FoilColorShiftMethod, FoilColorShiftByLedPair>
  >;
}

export interface FoilLightingTiming {
  totalMs: number;
  settleTimeoutCount: number;
}

export interface FoilLightingOptimizeOptions {
  readingSpread?: number;
  scanCameraExposure?: number | null;
}

export interface FoilReadingSpread {
  readingSpread: number;
  typicalVariation: number;
}

export interface FoilLightingExposureProfile {
  cameraExposure: number;
  framesPerLed?: number;
  timing?: FoilLightingTiming;
  profile: FoilLightingCardProfile;
}

export interface FoilLightingCalibrationSample {
  isFoil: boolean;
  profilesByCameraExposure: FoilLightingExposureProfile[];
}

export interface FoilLightingCalibrationCard extends FoilLightingCalibrationSample {
  guid: string;
  gameKey?: string | null;
  cardNumber: number;
  isRemoved: boolean;
  thumbnailUrl: string | null;
  colorShiftMapUrl?: string | null;
}

export type NewFoilLightingCalibrationCard = Omit<
  FoilLightingCalibrationCard,
  "guid" | "gameKey" | "isRemoved"
>;

export interface FoilLightingSettingsEvaluation {
  foilCardCount: number;
  nonFoilCardCount: number;
  missedFoilCount: number;
  falseFoilCount: number;
  lowestFoilColorShift: number;
  highestNonFoilColorShift: number;
}

export interface FoilLightingCalibrationResult {
  settings: FoilLightingDetectionSettings;
  evaluation: FoilLightingSettingsEvaluation;
}

export type FoilFinishRegionKey = "art" | "outsideArt";

export interface FoilFinishRegionBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface FoilFinishRegions
  extends Record<FoilFinishRegionKey, FoilFinishRegionBounds> {
  finishByRegion: Record<FoilFinishRegionKey, string>;
}

export interface FoilFinishRegionReading {
  artColorShift: number;
  outsideArtColorShift: number;
  foilRegion: FoilFinishRegionKey | null;
}

export interface FoilColorShiftMap {
  width: number;
  height: number;
  weightedShifts: Float32Array;
  weights: Float32Array;
}

export interface FoilColorShiftMapMeasurement {
  pairShifts: number[];
  map: FoilColorShiftMap;
}

export interface FoilColorShiftMeasurement {
  meanColorShift: number;
  finishRegionsByOrientation?: Record<ScanOrientation, FoilFinishRegionReading>;
  mapImageUrl?: string;
  hasStoredMapImage?: boolean;
}

export interface FoilLightingState {
  key: FoilLightingKey;
  isLedLit: readonly boolean[];
}
