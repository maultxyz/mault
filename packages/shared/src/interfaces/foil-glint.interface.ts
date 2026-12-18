import type {
  FOIL_GLINT_KEYS,
  FOIL_GLINT_SINGLE_LED_KEYS,
} from "../constants/foil-glint.constant";

export type FoilGlintKey = (typeof FOIL_GLINT_KEYS)[number];
export type FoilGlintSingleLedKey =
  (typeof FOIL_GLINT_SINGLE_LED_KEYS)[number];

export interface FoilGlintDetectionSettings {
  litLedKeys: FoilGlintSingleLedKey[];
  glintShareThreshold: number;
  glintMaxUnlitLevel: number;
  clippedChannelLevel: number;
  cameraExposure?: number;
}

export type FoilGlintPixelLevels = Pick<
  FoilGlintDetectionSettings,
  "glintMaxUnlitLevel" | "clippedChannelLevel"
>;

export interface FoilGlintCardProfile {
  facePixelCount: number;
  glintCountsByLed: number[][][];
}

export interface FoilGlintExposureProfile {
  cameraExposure: number;
  profile: FoilGlintCardProfile;
}

export interface FoilGlintCalibrationSample {
  isFoil: boolean;
  profilesByCameraExposure: FoilGlintExposureProfile[];
}

export interface FoilGlintCalibrationCard extends FoilGlintCalibrationSample {
  guid: string;
  cardNumber: number;
  isRemoved: boolean;
  thumbnailUrl: string | null;
}

export type NewFoilGlintCalibrationCard = Omit<
  FoilGlintCalibrationCard,
  "guid" | "isRemoved"
>;

export interface FoilGlintSettingsEvaluation {
  foilCardCount: number;
  nonFoilCardCount: number;
  missedFoilCount: number;
  falseFoilCount: number;
  lowestFoilGlintShare: number;
  highestNonFoilGlintShare: number;
}

export interface FoilGlintCalibrationResult {
  settings: FoilGlintDetectionSettings;
  evaluation: FoilGlintSettingsEvaluation;
}

export interface FoilGlintMeasurement {
  glintShare: number;
  colorShift: number;
}

export interface FoilGlintState {
  key: FoilGlintKey;
  isLedLit: readonly boolean[];
}
