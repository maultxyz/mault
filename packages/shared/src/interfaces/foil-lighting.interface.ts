import type {
  FOIL_LIGHTING_KEYS,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
} from "../constants/foil-lighting.constant";

export type FoilLightingKey = (typeof FOIL_LIGHTING_KEYS)[number];
export type FoilLightingSingleLedKey =
  (typeof FOIL_LIGHTING_SINGLE_LED_KEYS)[number];

export interface FoilLightingDetectionSettings {
  litLedKeys: FoilLightingSingleLedKey[];
  colorShiftThreshold: number;
  cameraExposure?: number;
}

export interface FoilLightingCardProfile {
  colorShiftByLedPair: number[];
}

export interface FoilLightingExposureProfile {
  cameraExposure: number;
  profile: FoilLightingCardProfile;
}

export interface FoilLightingCalibrationSample {
  isFoil: boolean;
  profilesByCameraExposure: FoilLightingExposureProfile[];
}

export interface FoilLightingCalibrationCard extends FoilLightingCalibrationSample {
  guid: string;
  cardNumber: number;
  isRemoved: boolean;
  thumbnailUrl: string | null;
}

export type NewFoilLightingCalibrationCard = Omit<
  FoilLightingCalibrationCard,
  "guid" | "isRemoved"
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

export interface FoilColorShiftMeasurement {
  meanColorShift: number;
}

export interface FoilLightingState {
  key: FoilLightingKey;
  isLedLit: readonly boolean[];
}
