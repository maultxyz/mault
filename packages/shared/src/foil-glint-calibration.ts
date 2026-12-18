import {
  FOIL_GLINT_CALIBRATION_CLIPPED_LEVELS,
  FOIL_GLINT_CALIBRATION_LED_COUNT_PENALTY,
  FOIL_GLINT_CALIBRATION_LOWEST_SHARE,
  FOIL_GLINT_CALIBRATION_MIN_CARDS_PER_FINISH,
  FOIL_GLINT_CALIBRATION_MIN_SHARE_THRESHOLD,
  FOIL_GLINT_CALIBRATION_MIN_LIT_LEDS,
  FOIL_GLINT_CALIBRATION_READING_SPREAD,
  FOIL_GLINT_CALIBRATION_SHARE_STEP,
  FOIL_GLINT_CALIBRATION_SHARE_STEP_COUNT,
  FOIL_GLINT_CALIBRATION_UNLIT_LEVELS,
  FOIL_GLINT_DETECTION_CAMERA_EXPOSURE,
  FOIL_GLINT_SINGLE_LED_KEYS,
} from "./constants/foil-glint.constant";
import type {
  FoilGlintCalibrationResult,
  FoilGlintCalibrationSample,
  FoilGlintCardProfile,
  FoilGlintDetectionSettings,
  FoilGlintSettingsEvaluation,
  FoilGlintSingleLedKey,
} from "./interfaces/foil-glint.interface";

interface ThresholdChoice {
  threshold: number;
  expectedErrorRate: number;
}

const UNLIT_LEVELS: readonly number[] = FOIL_GLINT_CALIBRATION_UNLIT_LEVELS;
const CLIPPED_LEVELS: readonly number[] = FOIL_GLINT_CALIBRATION_CLIPPED_LEVELS;

function glintShareAt(
  profile: FoilGlintCardProfile,
  ledIndexes: number[],
  unlitLevelIndex: number,
  clippedLevelIndex: number,
): number {
  let glintCount = 0;
  for (const ledIndex of ledIndexes) {
    glintCount = Math.max(
      glintCount,
      profile.glintCountsByLed[ledIndex]?.[unlitLevelIndex]?.[clippedLevelIndex] ?? 0,
    );
  }
  return glintCount / profile.facePixelCount;
}

function ledIndexesOf(keys: readonly FoilGlintSingleLedKey[]): number[] {
  return keys.map((key) => FOIL_GLINT_SINGLE_LED_KEYS.indexOf(key));
}

export function foilGlintGlintShare(
  profile: FoilGlintCardProfile,
  settings: FoilGlintDetectionSettings,
): number | null {
  const unlitLevelIndex = UNLIT_LEVELS.indexOf(settings.glintMaxUnlitLevel);
  const clippedLevelIndex = CLIPPED_LEVELS.indexOf(settings.clippedChannelLevel);
  if (unlitLevelIndex < 0 || clippedLevelIndex < 0) return null;
  return glintShareAt(
    profile,
    ledIndexesOf(settings.litLedKeys),
    unlitLevelIndex,
    clippedLevelIndex,
  );
}

export function foilGlintDetectionCameraExposure(
  settings: FoilGlintDetectionSettings | null | undefined,
  scanCameraExposure: number,
): number {
  return (
    settings?.cameraExposure ??
    Math.min(scanCameraExposure, FOIL_GLINT_DETECTION_CAMERA_EXPOSURE)
  );
}

function profileAtCameraExposure(
  sample: FoilGlintCalibrationSample,
  cameraExposure: number,
): FoilGlintCardProfile | null {
  return (
    sample.profilesByCameraExposure.find(
      (entry) => entry.cameraExposure === cameraExposure,
    )?.profile ?? null
  );
}

export function foilGlintSharedCameraExposures(
  samples: FoilGlintCalibrationSample[],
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

export function evaluateFoilGlintSettings(
  samples: FoilGlintCalibrationSample[],
  settings: FoilGlintDetectionSettings,
  cameraExposure: number,
): FoilGlintSettingsEvaluation | null {
  const evaluation: FoilGlintSettingsEvaluation = {
    foilCardCount: 0,
    nonFoilCardCount: 0,
    missedFoilCount: 0,
    falseFoilCount: 0,
    lowestFoilGlintShare: Number.POSITIVE_INFINITY,
    highestNonFoilGlintShare: 0,
  };
  for (const sample of samples) {
    const profile = profileAtCameraExposure(sample, cameraExposure);
    if (!profile) return null;
    const glintShare = foilGlintGlintShare(profile, settings);
    if (glintShare === null) return null;
    const isDetectedFoil = glintShare >= settings.glintShareThreshold;
    if (sample.isFoil) {
      evaluation.foilCardCount++;
      if (!isDetectedFoil) evaluation.missedFoilCount++;
      evaluation.lowestFoilGlintShare = Math.min(
        evaluation.lowestFoilGlintShare,
        glintShare,
      );
    } else {
      evaluation.nonFoilCardCount++;
      if (isDetectedFoil) evaluation.falseFoilCount++;
      evaluation.highestNonFoilGlintShare = Math.max(
        evaluation.highestNonFoilGlintShare,
        glintShare,
      );
    }
  }
  if (evaluation.foilCardCount === 0) evaluation.lowestFoilGlintShare = 0;
  return evaluation;
}

function glintShareStepOf(glintShare: number): number {
  const step = Math.round(
    Math.log(
      Math.max(glintShare, FOIL_GLINT_CALIBRATION_LOWEST_SHARE) /
        FOIL_GLINT_CALIBRATION_LOWEST_SHARE,
    ) / FOIL_GLINT_CALIBRATION_SHARE_STEP,
  );
  return Math.min(step, FOIL_GLINT_CALIBRATION_SHARE_STEP_COUNT - 1);
}

function glintShareAtStep(step: number): number {
  return (
    FOIL_GLINT_CALIBRATION_LOWEST_SHARE *
    Math.exp(step * FOIL_GLINT_CALIBRATION_SHARE_STEP)
  );
}

const FIRST_THRESHOLD_STEP = Math.ceil(
  Math.log(
    FOIL_GLINT_CALIBRATION_MIN_SHARE_THRESHOLD /
      FOIL_GLINT_CALIBRATION_LOWEST_SHARE,
  ) / FOIL_GLINT_CALIBRATION_SHARE_STEP,
);

const MISREAD_CHANCE_BY_STEP_DISTANCE = Float64Array.from(
  { length: 2 * FOIL_GLINT_CALIBRATION_SHARE_STEP_COUNT - 1 },
  (_, index) => {
    const stepDistance = index - (FOIL_GLINT_CALIBRATION_SHARE_STEP_COUNT - 1);
    return (
      1 /
      (1 +
        Math.exp(
          (-stepDistance * FOIL_GLINT_CALIBRATION_SHARE_STEP) /
            FOIL_GLINT_CALIBRATION_READING_SPREAD,
        ))
    );
  },
);

function misreadChance(stepDistance: number): number {
  return MISREAD_CHANCE_BY_STEP_DISTANCE[
    stepDistance + FOIL_GLINT_CALIBRATION_SHARE_STEP_COUNT - 1
  ];
}

function cardShareByStep(glintShares: number[]): Float64Array {
  const cardShares = new Float64Array(FOIL_GLINT_CALIBRATION_SHARE_STEP_COUNT);
  for (const glintShare of glintShares) {
    cardShares[glintShareStepOf(glintShare)] += 1 / glintShares.length;
  }
  return cardShares;
}

function bestThreshold(
  foilShares: number[],
  nonFoilShares: number[],
): ThresholdChoice {
  const foilByStep = cardShareByStep(foilShares);
  const nonFoilByStep = cardShareByStep(nonFoilShares);
  let bestStep = FIRST_THRESHOLD_STEP;
  let expectedErrorRate = Number.POSITIVE_INFINITY;
  for (
    let thresholdStep = FIRST_THRESHOLD_STEP;
    thresholdStep < FOIL_GLINT_CALIBRATION_SHARE_STEP_COUNT;
    thresholdStep++
  ) {
    let errorRate = 0;
    for (let step = 0; step < FOIL_GLINT_CALIBRATION_SHARE_STEP_COUNT; step++) {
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
  return { threshold: glintShareAtStep(bestStep), expectedErrorRate };
}

function ledKeySubsets(): FoilGlintSingleLedKey[][] {
  const subsets: FoilGlintSingleLedKey[][] = [];
  for (let mask = 1; mask < 1 << FOIL_GLINT_SINGLE_LED_KEYS.length; mask++) {
    const keys = FOIL_GLINT_SINGLE_LED_KEYS.filter(
      (_, ledIndex) => (mask & (1 << ledIndex)) !== 0,
    );
    if (keys.length >= FOIL_GLINT_CALIBRATION_MIN_LIT_LEDS) subsets.push(keys);
  }
  return subsets;
}

interface SettingsCandidate {
  settings: FoilGlintDetectionSettings;
  cost: number;
}

function bestCandidateAtCameraExposure(
  foilProfiles: FoilGlintCardProfile[],
  nonFoilProfiles: FoilGlintCardProfile[],
  cameraExposure: number,
): SettingsCandidate | null {
  let best: SettingsCandidate | null = null;
  const subsets = ledKeySubsets().map((keys) => ({
    keys,
    ledIndexes: ledIndexesOf(keys),
  }));
  for (let unlitLevelIndex = 0; unlitLevelIndex < UNLIT_LEVELS.length; unlitLevelIndex++) {
    for (
      let clippedLevelIndex = 0;
      clippedLevelIndex < CLIPPED_LEVELS.length;
      clippedLevelIndex++
    ) {
      for (const { keys, ledIndexes } of subsets) {
        const shareOf = (profile: FoilGlintCardProfile) =>
          glintShareAt(profile, ledIndexes, unlitLevelIndex, clippedLevelIndex);
        const choice = bestThreshold(
          foilProfiles.map(shareOf),
          nonFoilProfiles.map(shareOf),
        );
        const cost =
          choice.expectedErrorRate +
          FOIL_GLINT_CALIBRATION_LED_COUNT_PENALTY * keys.length;
        if (best && cost >= best.cost) continue;
        best = {
          settings: {
            litLedKeys: keys,
            glintShareThreshold: choice.threshold,
            glintMaxUnlitLevel: UNLIT_LEVELS[unlitLevelIndex],
            clippedChannelLevel: CLIPPED_LEVELS[clippedLevelIndex],
            cameraExposure,
          },
          cost,
        };
      }
    }
  }
  return best;
}

export function optimizeFoilGlintSettings(
  samples: FoilGlintCalibrationSample[],
): FoilGlintCalibrationResult | null {
  const foilSamples = samples.filter((sample) => sample.isFoil);
  const nonFoilSamples = samples.filter((sample) => !sample.isFoil);
  if (
    foilSamples.length < FOIL_GLINT_CALIBRATION_MIN_CARDS_PER_FINISH ||
    nonFoilSamples.length < FOIL_GLINT_CALIBRATION_MIN_CARDS_PER_FINISH
  )
    return null;

  let best: SettingsCandidate | null = null;
  for (const cameraExposure of foilGlintSharedCameraExposures(samples)) {
    const profilesAt = (finishSamples: FoilGlintCalibrationSample[]) =>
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
  const evaluation = evaluateFoilGlintSettings(
    samples,
    best.settings,
    best.settings.cameraExposure ?? FOIL_GLINT_DETECTION_CAMERA_EXPOSURE,
  );
  return evaluation ? { settings: best.settings, evaluation } : null;
}