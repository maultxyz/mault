import {
  FOIL_COLOR_SHIFT_METHODS,
  FOIL_COLOR_SHIFT_CALIBRATION_LOWEST,
  FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD,
  FOIL_COLOR_SHIFT_CALIBRATION_READING_SPREAD,
  FOIL_COLOR_SHIFT_CALIBRATION_STEP,
  FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT,
  FOIL_LIGHTING_CALIBRATION_EXPOSURE_CHANGE_PENALTY,
  FOIL_LIGHTING_CALIBRATION_LED_COUNT_PENALTY,
  FOIL_LIGHTING_CALIBRATION_METHOD_PENALTY,
  FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
  FOIL_LIGHTING_CALIBRATION_MIN_LIT_LEDS,
  FOIL_LIGHTING_CALIBRATION_NARROWED_EXPOSURE_COUNT,
  FOIL_LIGHTING_CALIBRATION_NARROWING_CARDS_PER_FINISH,
  FOIL_LIGHTING_DETECTION_CAMERA_EXPOSURE,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
  FOIL_READING_SPREAD_MAX,
  FOIL_READING_SPREAD_MIN,
  FOIL_READING_SPREAD_MIN_REPEATS,
} from "./constants/foil-lighting.constant";
import { foilColorShiftOf } from "./foil-color-shift";
import type {
  FoilColorShiftMethod,
  FoilLightingCalibrationResult,
  FoilLightingCalibrationSample,
  FoilLightingCardProfile,
  FoilLightingDetectionSettings,
  FoilLightingExposureProfile,
  FoilLightingOptimizeOptions,
  FoilLightingSettingsEvaluation,
  FoilLightingSingleLedKey,
  FoilReadingSpread,
  SorterFoilLightingSettings,
} from "./interfaces/foil-lighting.interface";

interface ThresholdChoice {
  threshold: number;
  expectedErrorRate: number;
}

interface SettingsCandidate {
  settings: FoilLightingDetectionSettings;
  cost: number;
}

export function foilLightingSettingsForGame(
  sorter: SorterFoilLightingSettings | null | undefined,
  gameKey: string | null | undefined,
): FoilLightingDetectionSettings | null {
  const byGameKey = sorter?.foilLightingSettingsByGameKey;
  const ownSettings =
    gameKey && byGameKey && Object.hasOwn(byGameKey, gameKey)
      ? byGameKey[gameKey]
      : null;
  return ownSettings ?? sorter?.foilLightingSettings ?? null;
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

function framesPerLedOf(measured: { framesPerLed?: number }): number {
  return measured.framesPerLed ?? 1;
}

export function isMeasuredWithFramesPerLed(
  sample: FoilLightingCalibrationSample,
  framesPerLed: number,
): boolean {
  return sample.profilesByCameraExposure.every(
    (entry) => framesPerLedOf(entry) === framesPerLed,
  );
}

function exposureProfileAt(
  sample: FoilLightingCalibrationSample,
  cameraExposure: number,
): FoilLightingExposureProfile | undefined {
  return sample.profilesByCameraExposure.find(
    (entry) => entry.cameraExposure === cameraExposure,
  );
}

function profileAtCameraExposure(
  sample: FoilLightingCalibrationSample,
  cameraExposure: number,
): FoilLightingCardProfile | null {
  return exposureProfileAt(sample, cameraExposure)?.profile ?? null;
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
    const entry = exposureProfileAt(sample, cameraExposure);
    if (!entry || framesPerLedOf(entry) !== framesPerLedOf(settings)) return null;
    const { profile } = entry;
    const colorShift = foilColorShiftOf(
      profile,
      settings.litLedKeys,
      settings.colorShiftMethod,
    );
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

function misreadChanceByStepDistance(readingSpread: number): Float64Array {
  return Float64Array.from(
    { length: 2 * FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT - 1 },
    (_, index) => {
      const stepDistance = index - (FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT - 1);
      return (
        1 /
        (1 +
          Math.exp(
            (-stepDistance * FOIL_COLOR_SHIFT_CALIBRATION_STEP) / readingSpread,
          ))
      );
    },
  );
}

export function foilReadingSpread(
  readingsByCard: number[][],
): FoilReadingSpread | null {
  let squaredDeviationSum = 0;
  let repeatCount = 0;
  for (const readings of readingsByCard) {
    if (readings.length < 2) continue;
    const logReadings = readings.map((reading) =>
      Math.log(Math.max(reading, FOIL_COLOR_SHIFT_CALIBRATION_LOWEST)),
    );
    const mean =
      logReadings.reduce((sum, reading) => sum + reading, 0) /
      logReadings.length;
    for (const reading of logReadings) {
      squaredDeviationSum += (reading - mean) ** 2;
    }
    repeatCount += readings.length - 1;
  }
  if (repeatCount < FOIL_READING_SPREAD_MIN_REPEATS) return null;
  const typicalVariation = Math.sqrt(squaredDeviationSum / repeatCount);
  return {
    typicalVariation,
    readingSpread: Math.min(
      Math.max((typicalVariation * Math.sqrt(3)) / Math.PI, FOIL_READING_SPREAD_MIN),
      FOIL_READING_SPREAD_MAX,
    ),
  };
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
  misreadChances: Float64Array,
): ThresholdChoice {
  const misreadChance = (stepDistance: number) =>
    misreadChances[stepDistance + FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT - 1];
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
  method: FoilColorShiftMethod,
  misreadChances: Float64Array,
): SettingsCandidate | null {
  let best: SettingsCandidate | null = null;
  for (const keys of ledKeySubsets()) {
    const shiftsOf = (profiles: FoilLightingCardProfile[]) =>
      profiles.flatMap(
        (profile) => foilColorShiftOf(profile, keys, method) ?? [],
      );
    const foilColorShifts = shiftsOf(foilProfiles);
    const nonFoilColorShifts = shiftsOf(nonFoilProfiles);
    if (
      foilColorShifts.length < foilProfiles.length ||
      nonFoilColorShifts.length < nonFoilProfiles.length
    )
      continue;
    const choice = bestThreshold(
      foilColorShifts,
      nonFoilColorShifts,
      misreadChances,
    );
    const cost =
      choice.expectedErrorRate +
      FOIL_LIGHTING_CALIBRATION_LED_COUNT_PENALTY * keys.length +
      (method === "standard" ? 0 : FOIL_LIGHTING_CALIBRATION_METHOD_PENALTY);
    if (best && cost >= best.cost) continue;
    best = {
      settings: {
        litLedKeys: keys,
        colorShiftThreshold: choice.threshold,
        cameraExposure,
        ...(method !== "standard" && { colorShiftMethod: method }),
      },
      cost,
    };
  }
  return best;
}

function hasCardsOfEachFinish(
  samples: FoilLightingCalibrationSample[],
  cardsPerFinish: number,
): boolean {
  const foilCount = samples.filter((sample) => sample.isFoil).length;
  return (
    foilCount >= cardsPerFinish && samples.length - foilCount >= cardsPerFinish
  );
}

function candidatesBestFirst(
  samples: FoilLightingCalibrationSample[],
  { readingSpread, scanCameraExposure }: FoilLightingOptimizeOptions,
  methods: readonly FoilColorShiftMethod[],
): SettingsCandidate[] {
  const misreadChances = misreadChanceByStepDistance(
    readingSpread ?? FOIL_COLOR_SHIFT_CALIBRATION_READING_SPREAD,
  );
  return foilLightingSharedCameraExposures(samples)
    .flatMap((cameraExposure) => {
      const profilesOf = (isFoil: boolean) =>
        samples.flatMap((sample) =>
          sample.isFoil === isFoil
            ? (profileAtCameraExposure(sample, cameraExposure) ?? [])
            : [],
        );
      const foilProfiles = profilesOf(true);
      const nonFoilProfiles = profilesOf(false);
      const exposureChangePenalty =
        scanCameraExposure == null || cameraExposure === scanCameraExposure
          ? 0
          : FOIL_LIGHTING_CALIBRATION_EXPOSURE_CHANGE_PENALTY;
      return methods.flatMap((method) => {
        const candidate = bestCandidateAtCameraExposure(
          foilProfiles,
          nonFoilProfiles,
          cameraExposure,
          method,
          misreadChances,
        );
        return candidate
          ? [{ ...candidate, cost: candidate.cost + exposureChangePenalty }]
          : [];
      });
    })
    .sort((first, second) => first.cost - second.cost);
}

export function narrowedFoilLightingCameraExposures(
  samples: FoilLightingCalibrationSample[],
  options: FoilLightingOptimizeOptions = {},
): number[] | null {
  if (
    !hasCardsOfEachFinish(
      samples,
      FOIL_LIGHTING_CALIBRATION_NARROWING_CARDS_PER_FINISH,
    )
  )
    return null;
  const shared = foilLightingSharedCameraExposures(samples);
  if (shared.length <= FOIL_LIGHTING_CALIBRATION_NARROWED_EXPOSURE_COUNT) {
    return shared;
  }
  return candidatesBestFirst(samples, options, ["standard"])
    .slice(0, FOIL_LIGHTING_CALIBRATION_NARROWED_EXPOSURE_COUNT)
    .flatMap((candidate) => candidate.settings.cameraExposure ?? [])
    .sort((lower, higher) => lower - higher);
}

export function comparableFoilLightingSamples<
  Sample extends FoilLightingCalibrationSample,
>(ownSamples: Sample[], reusedSamples: Sample[]): Sample[] {
  const candidateExposures =
    ownSamples.length > 0
      ? foilLightingSharedCameraExposures(ownSamples)
      : [
          ...new Set(
            reusedSamples.flatMap((sample) =>
              sample.profilesByCameraExposure.map(
                (entry) => entry.cameraExposure,
              ),
            ),
          ),
        ].sort((lower, higher) => lower - higher);
  let best: Sample[] = [];
  let bestSmallerStack = -1;
  for (const cameraExposure of candidateExposures) {
    const measured = reusedSamples.filter((sample) =>
      profileAtCameraExposure(sample, cameraExposure),
    );
    const together = [...ownSamples, ...measured];
    const foilCount = together.filter((sample) => sample.isFoil).length;
    const smallerStack = Math.min(foilCount, together.length - foilCount);
    if (
      smallerStack > bestSmallerStack ||
      (smallerStack === bestSmallerStack && measured.length > best.length)
    ) {
      best = measured;
      bestSmallerStack = smallerStack;
    }
  }
  return best;
}

export function optimizeFoilColorShiftSettings(
  samples: FoilLightingCalibrationSample[],
  options: FoilLightingOptimizeOptions = {},
): FoilLightingCalibrationResult | null {
  if (
    !hasCardsOfEachFinish(
      samples,
      FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
    )
  )
    return null;

  const [best] = candidatesBestFirst(samples, options, FOIL_COLOR_SHIFT_METHODS);
  if (!best) return null;
  const framesPerLed = samples[0].profilesByCameraExposure[0]?.framesPerLed;
  if (framesPerLed !== undefined) best.settings.framesPerLed = framesPerLed;
  if (options.readingSpread !== undefined)
    best.settings.readingSpread = options.readingSpread;
  const evaluation = evaluateFoilColorShiftSettings(
    samples,
    best.settings,
    best.settings.cameraExposure ?? FOIL_LIGHTING_DETECTION_CAMERA_EXPOSURE,
  );
  return evaluation ? { settings: best.settings, evaluation } : null;
}
