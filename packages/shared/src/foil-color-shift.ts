import {
  FOIL_COLOR_SHIFT_CLIPPING_FADE_EXPONENT,
  FOIL_COLOR_SHIFT_DARK_FADE_EXPONENT,
  FOIL_COLOR_SHIFT_HALF_WEIGHT_LED_LIGHT,
  FOIL_COLOR_SHIFT_LED_PAIR_COUNT,
  FOIL_COLOR_SHIFT_UNCERTAIN_RATIO,
  FOIL_LIGHTING_ANALYSIS_HEIGHT,
  FOIL_LIGHTING_ANALYSIS_WIDTH,
  FOIL_LIGHTING_EDGE_MARGIN_X,
  FOIL_LIGHTING_EDGE_MARGIN_Y,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
} from "./constants/foil-lighting.constant";
import type { FoilDetection } from "./interfaces/foil-detection.interface";
import type {
  FoilColorShiftByLedPair,
  FoilColorShiftMapMeasurement,
  FoilColorShiftMethod,
  FoilFinishRegions,
  FoilLightingCardProfile,
  FoilLightingDetectionSettings,
  FoilLightingSingleLedKey,
} from "./interfaces/foil-lighting.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";
import { readFoilFinishRegions } from "./foil-color-shift-map";

const LINEAR_LIGHT_BY_LEVEL = Float32Array.from({ length: 256 }, (_, level) => {
  const channel = level / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
});

function linearLightAt(level: number): number {
  const lowerLevel = Math.floor(level);
  const lowerLight = LINEAR_LIGHT_BY_LEVEL[lowerLevel];
  return lowerLevel === level
    ? lowerLight
    : lowerLight +
        (level - lowerLevel) *
          (LINEAR_LIGHT_BY_LEVEL[lowerLevel + 1] - lowerLight);
}

const ANALYSIS_PIXEL_COUNT =
  FOIL_LIGHTING_ANALYSIS_WIDTH * FOIL_LIGHTING_ANALYSIS_HEIGHT;

export function averagedFoilAnalysisPixels(images: RgbaImage[]): Float32Array {
  const pixels = new Float32Array(ANALYSIS_PIXEL_COUNT * 3);
  for (const image of images) addAnalysisPixels(pixels, image);
  for (let index = 0; index < pixels.length; index++) {
    pixels[index] =
      images.length === 1
        ? Math.round(pixels[index])
        : pixels[index] / images.length;
  }
  return pixels;
}

function addAnalysisPixels(pixels: Float32Array, image: RgbaImage): void {
  const redOffset = image.channelOrder === "bgra" ? 2 : 0;
  const blueOffset = 2 - redOffset;
  for (let y = 0; y < FOIL_LIGHTING_ANALYSIS_HEIGHT; y++) {
    const top = Math.floor((y * image.height) / FOIL_LIGHTING_ANALYSIS_HEIGHT);
    const bottom = Math.max(
      top + 1,
      Math.floor(((y + 1) * image.height) / FOIL_LIGHTING_ANALYSIS_HEIGHT),
    );
    for (let x = 0; x < FOIL_LIGHTING_ANALYSIS_WIDTH; x++) {
      const left = Math.floor((x * image.width) / FOIL_LIGHTING_ANALYSIS_WIDTH);
      const right = Math.max(
        left + 1,
        Math.floor(((x + 1) * image.width) / FOIL_LIGHTING_ANALYSIS_WIDTH),
      );
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let sourceY = top; sourceY < bottom; sourceY++) {
        for (let sourceX = left; sourceX < right; sourceX++) {
          const offset = (sourceY * image.width + sourceX) * 4;
          red += image.data[offset + redOffset];
          green += image.data[offset + 1];
          blue += image.data[offset + blueOffset];
        }
      }
      const sampleCount = (bottom - top) * (right - left);
      const target = (y * FOIL_LIGHTING_ANALYSIS_WIDTH + x) * 3;
      pixels[target] += red / sampleCount;
      pixels[target + 1] += green / sampleCount;
      pixels[target + 2] += blue / sampleCount;
    }
  }
}

function isInsideCardFace(pixelIndex: number): boolean {
  const x = pixelIndex % FOIL_LIGHTING_ANALYSIS_WIDTH;
  const y = Math.floor(pixelIndex / FOIL_LIGHTING_ANALYSIS_WIDTH);
  return (
    x >= FOIL_LIGHTING_ANALYSIS_WIDTH * FOIL_LIGHTING_EDGE_MARGIN_X &&
    x <= FOIL_LIGHTING_ANALYSIS_WIDTH * (1 - FOIL_LIGHTING_EDGE_MARGIN_X) &&
    y >= FOIL_LIGHTING_ANALYSIS_HEIGHT * FOIL_LIGHTING_EDGE_MARGIN_Y &&
    y <= FOIL_LIGHTING_ANALYSIS_HEIGHT * (1 - FOIL_LIGHTING_EDGE_MARGIN_Y)
  );
}

function maxChannel(pixels: Float32Array, offset: number): number {
  return Math.max(pixels[offset], pixels[offset + 1], pixels[offset + 2]);
}

function readingWeight(
  light: number,
  brightestChannel: number,
  fadesDarkAreas: boolean,
): number {
  const ledLightShare = light / (light + FOIL_COLOR_SHIFT_HALF_WEIGHT_LED_LIGHT);
  const ledLightWeight = fadesDarkAreas
    ? ledLightShare ** FOIL_COLOR_SHIFT_DARK_FADE_EXPONENT
    : ledLightShare;
  const clippingWeight =
    1 - (brightestChannel / 255) ** FOIL_COLOR_SHIFT_CLIPPING_FADE_EXPONENT;
  return ledLightWeight * clippingWeight;
}

export function ledPairIndex(
  lowerIndex: number,
  higherIndex: number,
  ledCount: number,
): number {
  return (
    (lowerIndex * (2 * ledCount - lowerIndex - 1)) / 2 +
    (higherIndex - lowerIndex - 1)
  );
}

interface PixelChromaticities {
  redShares: Float32Array;
  greenShares: Float32Array;
  weights: Float32Array;
}

function meanTintDifference(
  first: PixelChromaticities,
  second: PixelChromaticities,
): { red: number; green: number } {
  let redSum = 0;
  let greenSum = 0;
  let weightSum = 0;
  for (let pixelIndex = 0; pixelIndex < ANALYSIS_PIXEL_COUNT; pixelIndex++) {
    const weight = first.weights[pixelIndex] * second.weights[pixelIndex];
    if (weight === 0) continue;
    redSum +=
      weight * (first.redShares[pixelIndex] - second.redShares[pixelIndex]);
    greenSum +=
      weight * (first.greenShares[pixelIndex] - second.greenShares[pixelIndex]);
    weightSum += weight;
  }
  return weightSum === 0
    ? { red: 0, green: 0 }
    : { red: redSum / weightSum, green: greenSum / weightSum };
}

function chromaticityByPixel(
  lit: Float32Array,
  unlit: Float32Array,
  fadesDarkAreas: boolean,
): PixelChromaticities {
  const redShares = new Float32Array(ANALYSIS_PIXEL_COUNT);
  const greenShares = new Float32Array(ANALYSIS_PIXEL_COUNT);
  const weights = new Float32Array(ANALYSIS_PIXEL_COUNT);
  for (let pixelIndex = 0; pixelIndex < ANALYSIS_PIXEL_COUNT; pixelIndex++) {
    if (!isInsideCardFace(pixelIndex)) continue;
    const offset = pixelIndex * 3;
    const red = Math.max(
      0,
      linearLightAt(lit[offset]) - linearLightAt(unlit[offset]),
    );
    const green = Math.max(
      0,
      linearLightAt(lit[offset + 1]) - linearLightAt(unlit[offset + 1]),
    );
    const blue = Math.max(
      0,
      linearLightAt(lit[offset + 2]) - linearLightAt(unlit[offset + 2]),
    );
    const light = red + green + blue;
    if (light === 0) continue;
    redShares[pixelIndex] = red / light;
    greenShares[pixelIndex] = green / light;
    weights[pixelIndex] = readingWeight(
      light,
      maxChannel(lit, offset),
      fadesDarkAreas,
    );
  }
  return { redShares, greenShares, weights };
}

export function measureFoilColorShiftMap(
  litFrames: RgbaImage[],
  unlitFrame: RgbaImage,
): FoilColorShiftMapMeasurement | null {
  return measureFoilColorShiftPixels(
    litFrames.map((frame) => averagedFoilAnalysisPixels([frame])),
    averagedFoilAnalysisPixels([unlitFrame]),
  );
}

export function measureFoilColorShiftPixels(
  litPixels: Float32Array[],
  unlitPixels: Float32Array,
  method: FoilColorShiftMethod = "standard",
): FoilColorShiftMapMeasurement | null {
  if (litPixels.length < 2) return null;
  const evensTint = method === "evenTint" || method === "evenTintDarkFade";
  const fadesDarkAreas = method === "darkFade" || method === "evenTintDarkFade";
  const chromaticities = litPixels.map((pixels) =>
    chromaticityByPixel(pixels, unlitPixels, fadesDarkAreas),
  );
  const pairShifts: number[] = [];
  const weightedShifts = new Float32Array(ANALYSIS_PIXEL_COUNT);
  const weights = new Float32Array(ANALYSIS_PIXEL_COUNT);
  for (let lower = 0; lower < chromaticities.length; lower++) {
    for (let higher = lower + 1; higher < chromaticities.length; higher++) {
      const first = chromaticities[lower];
      const second = chromaticities[higher];
      const tint = evensTint
        ? meanTintDifference(first, second)
        : { red: 0, green: 0 };
      let weightedShiftSum = 0;
      let weightSum = 0;
      for (let pixelIndex = 0; pixelIndex < ANALYSIS_PIXEL_COUNT; pixelIndex++) {
        const weight = first.weights[pixelIndex] * second.weights[pixelIndex];
        if (weight === 0) continue;
        const redDifference =
          first.redShares[pixelIndex] - second.redShares[pixelIndex] - tint.red;
        const greenDifference =
          first.greenShares[pixelIndex] -
          second.greenShares[pixelIndex] -
          tint.green;
        const weightedShift =
          weight *
          Math.sqrt(redDifference ** 2 + greenDifference ** 2);
        weightedShiftSum += weightedShift;
        weightSum += weight;
        weightedShifts[pixelIndex] += weightedShift;
        weights[pixelIndex] += weight;
      }
      pairShifts.push(weightSum === 0 ? 0 : weightedShiftSum / weightSum);
    }
  }
  return {
    pairShifts,
    map: {
      width: FOIL_LIGHTING_ANALYSIS_WIDTH,
      height: FOIL_LIGHTING_ANALYSIS_HEIGHT,
      weightedShifts,
      weights,
    },
  };
}

export function combinedFoilMeasurement(
  first: FoilColorShiftMapMeasurement,
  second: FoilColorShiftMapMeasurement,
): FoilColorShiftMapMeasurement {
  return {
    pairShifts: first.pairShifts.map(
      (shift, index) => (shift + second.pairShifts[index]) / 2,
    ),
    map: {
      ...first.map,
      weightedShifts: first.map.weightedShifts.map(
        (shift, index) => shift + second.map.weightedShifts[index],
      ),
      weights: first.map.weights.map(
        (weight, index) => weight + second.map.weights[index],
      ),
    },
  };
}

export function isUncertainFoilMeasurement(
  measurement: FoilColorShiftMapMeasurement,
  settings: FoilLightingDetectionSettings,
): boolean {
  const foilScore =
    meanOfPairShifts(measurement.pairShifts) / settings.colorShiftThreshold;
  return (
    foilScore >= 1 / FOIL_COLOR_SHIFT_UNCERTAIN_RATIO &&
    foilScore <= FOIL_COLOR_SHIFT_UNCERTAIN_RATIO
  );
}

export function measureColorShiftByFramePair(
  litFrames: RgbaImage[],
  unlitFrame: RgbaImage,
): number[] | null {
  return measureFoilColorShiftMap(litFrames, unlitFrame)?.pairShifts ?? null;
}

export function meanOfPairShifts(pairShifts: readonly number[]): number {
  return pairShifts.length === 0
    ? 0
    : pairShifts.reduce((sum, shift) => sum + shift, 0) / pairShifts.length;
}

function ledPairIndexes(
  litLedKeys: readonly FoilLightingSingleLedKey[],
): number[] {
  const ledIndexes = litLedKeys.map((key) =>
    FOIL_LIGHTING_SINGLE_LED_KEYS.indexOf(key),
  );
  return ledIndexes.flatMap((first, position) =>
    ledIndexes
      .slice(position + 1)
      .map((second) =>
        ledPairIndex(
          Math.min(first, second),
          Math.max(first, second),
          FOIL_LIGHTING_SINGLE_LED_KEYS.length,
        ),
      ),
  );
}

export function colorShiftByLedPairFrom(
  litLedKeys: readonly FoilLightingSingleLedKey[],
  pairShifts: number[],
): FoilColorShiftByLedPair {
  const colorShiftByLedPair: FoilColorShiftByLedPair = Array.from(
    { length: FOIL_COLOR_SHIFT_LED_PAIR_COUNT },
    () => null,
  );
  for (const [position, pairIndex] of ledPairIndexes(litLedKeys).entries()) {
    colorShiftByLedPair[pairIndex] = pairShifts[position];
  }
  return colorShiftByLedPair;
}

export function foilColorShiftOf(
  profile: FoilLightingCardProfile,
  litLedKeys: readonly FoilLightingSingleLedKey[],
  method: FoilColorShiftMethod = "standard",
): number | null {
  const colorShiftByLedPair =
    method === "standard"
      ? profile.colorShiftByLedPair
      : profile.colorShiftByMethod?.[method];
  if (!colorShiftByLedPair) return null;
  const selected: number[] = [];
  for (const pairIndex of ledPairIndexes(litLedKeys)) {
    const colorShift = colorShiftByLedPair[pairIndex];
    if (colorShift === null || colorShift === undefined) return null;
    selected.push(colorShift);
  }
  return selected.length === 0 ? null : meanOfPairShifts(selected);
}

export function detectFoilFromColorShift(
  litFrames: RgbaImage[],
  unlitFrame: RgbaImage,
  settings: FoilLightingDetectionSettings,
  finishRegions?: FoilFinishRegions | null,
): FoilDetection | null {
  const measurement = measureFoilColorShiftMap(litFrames, unlitFrame);
  return (
    measurement &&
    foilDetectionFromMeasurement(measurement, settings, finishRegions)
  );
}

export function foilDetectionFromMeasurement(
  measurement: FoilColorShiftMapMeasurement,
  settings: FoilLightingDetectionSettings,
  finishRegions?: FoilFinishRegions | null,
): FoilDetection {
  const meanColorShift = meanOfPairShifts(measurement.pairShifts);
  const foilScore = meanColorShift / settings.colorShiftThreshold;
  return {
    method: "colorShift",
    foilScore,
    isFoilDetected: foilScore >= 1,
    colorShiftMeasurement: {
      meanColorShift,
      ...(finishRegions && {
        finishRegionsByOrientation: {
          upright: readFoilFinishRegions(
            measurement.map,
            finishRegions,
            "upright",
            settings.colorShiftThreshold,
          ),
          rotated: readFoilFinishRegions(
            measurement.map,
            finishRegions,
            "rotated",
            settings.colorShiftThreshold,
          ),
        },
      }),
    },
  };
}
