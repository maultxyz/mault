import {
  FOIL_COLOR_SHIFT_CALIBRATION_LOWEST,
  FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD,
  FOIL_COLOR_SHIFT_CALIBRATION_READING_SPREAD,
  FOIL_COLOR_SHIFT_CALIBRATION_STEP,
  FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT,
  FOIL_LIGHTING_CALIBRATION_LED_COUNT_PENALTY,
  FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
  FOIL_LIGHTING_CALIBRATION_MIN_LIT_LEDS,
  FOIL_LIGHTING_DETECTION_CAMERA_EXPOSURE,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
} from "./constants/foil-lighting.constant";
import { foilColorShiftOf } from "./foil-color-shift";
import type {
  FoilLightingCalibrationResult,
  FoilLightingCalibrationSample,
  FoilLightingCardProfile,
  FoilLightingDetectionSettings,
  FoilLightingSettingsEvaluation,
  FoilLightingSingleLedKey,
} from "./interfaces/foil-lighting.interface";

interface ThresholdChoice {
  threshold: number;
  expectedErrorRate: number;
}

interface SettingsCandidate {
  settings: FoilLightingDetectionSettings;
  cost: number;
}

export function foilLightingDetectionCameraExposure(
  settings: FoilLightingDetectionSettings | null | undefined,
  scanCameraExposure: number,
): number {
  return (
    settings?.cameraExposure ??
    Math.min(scanCameraExposure, FOIL_LIGHTING_DETECTION_CAMERA_EXPOSURE)
  );
}

function profileAtCameraExposure(
  sample: FoilLightingCalibrationSample,
  cameraExposure: number,
): FoilLightingCardProfile | null {
  return (
    sample.profilesByCameraExposure.find(
      (entry) => entry.cameraExposure === cameraExposure,
    )?.profile ?? null
  );
}

export function foilLightingSharedCameraExposures(
  samples: FoilLightingCalibrationSample[],
): number[] {
  const [first, ...rest] = samples;
  if (!first) return [];
  return first.profilesByCameraExposure
    .map((entry) => entry.cameraExposure)
    .filter((cameraExposure) =>
      rest.every((sample) => profileAtCameraExposure(sample, cameraExposure)),
    )
    .sort((lower, higher) => lower - higher);
}

export function evaluateFoilColorShiftSettings(
  samples: FoilLightingCalibrationSample[],
  settings: FoilLightingDetectionSettings,
  cameraExposure: number,
): FoilLightingSettingsEvaluation | null {
  const evaluation: FoilLightingSettingsEvaluation = {
    foilCardCount: 0,
    nonFoilCardCount: 0,
    missedFoilCount: 0,
    falseFoilCount: 0,
    lowestFoilColorShift: Number.POSITIVE_INFINITY,
    highestNonFoilColorShift: 0,
  };
  for (const sample of samples) {
    const profile = profileAtCameraExposure(sample, cameraExposure);
    if (!profile) return null;
    const colorShift = foilColorShiftOf(profile, settings.litLedKeys);
    if (colorShift === null) return null;
    const isDetectedFoil = colorShift >= settings.colorShiftThreshold;
    if (sample.isFoil) {
      evaluation.foilCardCount++;
      if (!isDetectedFoil) evaluation.missedFoilCount++;
      evaluation.lowestFoilColorShift = Math.min(
        evaluation.lowestFoilColorShift,
        colorShift,
      );
    } else {
      evaluation.nonFoilCardCount++;
      if (isDetectedFoil) evaluation.falseFoilCount++;
      evaluation.highestNonFoilColorShift = Math.max(
        evaluation.highestNonFoilColorShift,
        colorShift,
      );
    }
  }
  if (evaluation.foilCardCount === 0) evaluation.lowestFoilColorShift = 0;
  return evaluation;
}

function colorShiftStepOf(colorShift: number): number {
  const step = Math.round(
    Math.log(
      Math.max(colorShift, FOIL_COLOR_SHIFT_CALIBRATION_LOWEST) /
        FOIL_COLOR_SHIFT_CALIBRATION_LOWEST,
    ) / FOIL_COLOR_SHIFT_CALIBRATION_STEP,
  );
  return Math.min(step, FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT - 1);
}

function colorShiftAtStep(step: number): number {
  return (
    FOIL_COLOR_SHIFT_CALIBRATION_LOWEST *
    Math.exp(step * FOIL_COLOR_SHIFT_CALIBRATION_STEP)
  );
}

const FIRST_THRESHOLD_STEP = Math.ceil(
  Math.log(
    FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD /
      FOIL_COLOR_SHIFT_CALIBRATION_LOWEST,
  ) / FOIL_COLOR_SHIFT_CALIBRATION_STEP,
);

const MISREAD_CHANCE_BY_STEP_DISTANCE = Float64Array.from(
  { length: 2 * FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT - 1 },
  (_, index) => {
    const stepDistance = index - (FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT - 1);
    return (
      1 /
      (1 +
        Math.exp(
          (-stepDistance * FOIL_COLOR_SHIFT_CALIBRATION_STEP) /
            FOIL_COLOR_SHIFT_CALIBRATION_READING_SPREAD,
        ))
    );
  },
);

function misreadChance(stepDistance: number): number {
  return MISREAD_CHANCE_BY_STEP_DISTANCE[
    stepDistance + FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT - 1
  ];
}

function cardShareByStep(colorShifts: number[]): Float64Array {
  const cardShares = new Float64Array(FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT);
  for (const colorShift of colorShifts) {
    cardShares[colorShiftStepOf(colorShift)] += 1 / colorShifts.length;
  }
  return cardShares;
}

function bestThreshold(
  foilColorShifts: number[],
  nonFoilColorShifts: number[],
): ThresholdChoice {
  const foilByStep = cardShareByStep(foilColorShifts);
  const nonFoilByStep = cardShareByStep(nonFoilColorShifts);
  let bestStep = FIRST_THRESHOLD_STEP;
  let expectedErrorRate = Number.POSITIVE_INFINITY;
  for (
    let thresholdStep = FIRST_THRESHOLD_STEP;
    thresholdStep < FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT;
    thresholdStep++
  ) {
    let errorRate = 0;
    for (let step = 0; step < FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT; step++) {
      if (foilByStep[step] > 0) {
        errorRate += foilByStep[step] * misreadChance(thresholdStep - step);
      }
      if (nonFoilByStep[step] > 0) {
        errorRate += nonFoilByStep[step] * misreadChance(step - thresholdStep);
      }
    }
    if (errorRate < expectedErrorRate) {
      expectedErrorRate = errorRate;
      bestStep = thresholdStep;
    }
  }
  return { threshold: colorShiftAtStep(bestStep), expectedErrorRate };
}

function ledKeySubsets(): FoilLightingSingleLedKey[][] {
  const subsets: FoilLightingSingleLedKey[][] = [];
  for (let mask = 1; mask < 1 << FOIL_LIGHTING_SINGLE_LED_KEYS.length; mask++) {
    const keys = FOIL_LIGHTING_SINGLE_LED_KEYS.filter(
      (_, ledIndex) => (mask & (1 << ledIndex)) !== 0,
    );
    if (keys.length >= FOIL_LIGHTING_CALIBRATION_MIN_LIT_LEDS) subsets.push(keys);
  }
  return subsets;
}

function bestCandidateAtCameraExposure(
  foilProfiles: FoilLightingCardProfile[],
  nonFoilProfiles: FoilLightingCardProfile[],
  cameraExposure: number,
): SettingsCandidate | null {
  let best: SettingsCandidate | null = null;
  for (const keys of ledKeySubsets()) {
    const shiftOf = (profile: FoilLightingCardProfile) =>
      foilColorShiftOf(profile, keys) ?? 0;
    const choice = bestThreshold(
      foilProfiles.map(shiftOf),
      nonFoilProfiles.map(shiftOf),
    );
    const cost =
      choice.expectedErrorRate +
      FOIL_LIGHTING_CALIBRATION_LED_COUNT_PENALTY * keys.length;
    if (best && cost >= best.cost) continue;
    best = {
      settings: {
        litLedKeys: keys,
        colorShiftThreshold: choice.threshold,
        cameraExposure,
      },
      cost,
    };
  }
  return best;
}

export function optimizeFoilColorShiftSettings(
  samples: FoilLightingCalibrationSample[],
): FoilLightingCalibrationResult | null {
  const foilSamples = samples.filter((sample) => sample.isFoil);
  const nonFoilSamples = samples.filter((sample) => !sample.isFoil);
  if (
    foilSamples.length < FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH ||
    nonFoilSamples.length < FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH
  )
    return null;

  let best: SettingsCandidate | null = null;
  for (const cameraExposure of foilLightingSharedCameraExposures(samples)) {
    const profilesAt = (finishSamples: FoilLightingCalibrationSample[]) =>
      finishSamples.flatMap(
        (sample) => profileAtCameraExposure(sample, cameraExposure) ?? [],
      );
    const candidate = bestCandidateAtCameraExposure(
      profilesAt(foilSamples),
      profilesAt(nonFoilSamples),
      cameraExposure,
    );
    if (candidate && (!best || candidate.cost < best.cost)) best = candidate;
  }
  if (!best) return null;
  const evaluation = evaluateFoilColorShiftSettings(
    samples,
    best.settings,
    best.settings.cameraExposure ?? FOIL_LIGHTING_DETECTION_CAMERA_EXPOSURE,
  );
  return evaluation ? { settings: best.settings, evaluation } : null;
}
