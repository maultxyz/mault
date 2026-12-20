import {
  FOIL_COLOR_SHIFT_CLIPPING_FADE_EXPONENT,
  FOIL_COLOR_SHIFT_HALF_WEIGHT_LED_LIGHT,
  FOIL_LIGHTING_ANALYSIS_HEIGHT,
  FOIL_LIGHTING_ANALYSIS_WIDTH,
  FOIL_LIGHTING_EDGE_MARGIN_X,
  FOIL_LIGHTING_EDGE_MARGIN_Y,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
} from "./constants/foil-lighting.constant";
import type { FoilDetection } from "./interfaces/foil-detection.interface";
import type {
  FoilLightingCardProfile,
  FoilLightingDetectionSettings,
  FoilLightingSingleLedKey,
} from "./interfaces/foil-lighting.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";

const LINEAR_LIGHT_BY_LEVEL = Float32Array.from({ length: 256 }, (_, level) => {
  const channel = level / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
});

const ANALYSIS_PIXEL_COUNT =
  FOIL_LIGHTING_ANALYSIS_WIDTH * FOIL_LIGHTING_ANALYSIS_HEIGHT;

function analysisPixels(image: RgbaImage): Uint8Array {
  const pixels = new Uint8Array(ANALYSIS_PIXEL_COUNT * 3);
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
      pixels[target] = Math.round(red / sampleCount);
      pixels[target + 1] = Math.round(green / sampleCount);
      pixels[target + 2] = Math.round(blue / sampleCount);
    }
  }
  return pixels;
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

function maxChannel(pixels: Uint8Array, offset: number): number {
  return Math.max(pixels[offset], pixels[offset + 1], pixels[offset + 2]);
}

function readingWeight(light: number, brightestChannel: number): number {
  const ledLightWeight = light / (light + FOIL_COLOR_SHIFT_HALF_WEIGHT_LED_LIGHT);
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

function chromaticityByPixel(
  lit: Uint8Array,
  unlit: Uint8Array,
): { redShares: Float32Array; greenShares: Float32Array; weights: Float32Array } {
  const redShares = new Float32Array(ANALYSIS_PIXEL_COUNT);
  const greenShares = new Float32Array(ANALYSIS_PIXEL_COUNT);
  const weights = new Float32Array(ANALYSIS_PIXEL_COUNT);
  for (let pixelIndex = 0; pixelIndex < ANALYSIS_PIXEL_COUNT; pixelIndex++) {
    if (!isInsideCardFace(pixelIndex)) continue;
    const offset = pixelIndex * 3;
    const red = Math.max(
      0,
      LINEAR_LIGHT_BY_LEVEL[lit[offset]] - LINEAR_LIGHT_BY_LEVEL[unlit[offset]],
    );
    const green = Math.max(
      0,
      LINEAR_LIGHT_BY_LEVEL[lit[offset + 1]] -
        LINEAR_LIGHT_BY_LEVEL[unlit[offset + 1]],
    );
    const blue = Math.max(
      0,
      LINEAR_LIGHT_BY_LEVEL[lit[offset + 2]] -
        LINEAR_LIGHT_BY_LEVEL[unlit[offset + 2]],
    );
    const light = red + green + blue;
    if (light === 0) continue;
    redShares[pixelIndex] = red / light;
    greenShares[pixelIndex] = green / light;
    weights[pixelIndex] = readingWeight(light, maxChannel(lit, offset));
  }
  return { redShares, greenShares, weights };
}

export function measureColorShiftByFramePair(
  litFrames: RgbaImage[],
  unlitFrame: RgbaImage,
): number[] | null {
  if (litFrames.length < 2) return null;
  const unlit = analysisPixels(unlitFrame);
  const chromaticities = litFrames.map((frame) =>
    chromaticityByPixel(analysisPixels(frame), unlit),
  );
  const pairShifts: number[] = [];
  for (let lower = 0; lower < chromaticities.length; lower++) {
    for (let higher = lower + 1; higher < chromaticities.length; higher++) {
      const first = chromaticities[lower];
      const second = chromaticities[higher];
      let weightedShiftSum = 0;
      let weightSum = 0;
      for (let pixelIndex = 0; pixelIndex < ANALYSIS_PIXEL_COUNT; pixelIndex++) {
        const weight = first.weights[pixelIndex] * second.weights[pixelIndex];
        if (weight === 0) continue;
        const redDifference =
          first.redShares[pixelIndex] - second.redShares[pixelIndex];
        const greenDifference =
          first.greenShares[pixelIndex] - second.greenShares[pixelIndex];
        weightedShiftSum += weight * Math.hypot(redDifference, greenDifference);
        weightSum += weight;
      }
      pairShifts.push(weightSum === 0 ? 0 : weightedShiftSum / weightSum);
    }
  }
  return pairShifts;
}

export function meanOfPairShifts(pairShifts: readonly number[]): number {
  return pairShifts.length === 0
    ? 0
    : pairShifts.reduce((sum, shift) => sum + shift, 0) / pairShifts.length;
}

export function foilColorShiftOf(
  profile: FoilLightingCardProfile,
  litLedKeys: readonly FoilLightingSingleLedKey[],
): number | null {
  const ledIndexes = litLedKeys
    .map((key) => FOIL_LIGHTING_SINGLE_LED_KEYS.indexOf(key))
    .sort((lower, higher) => lower - higher);
  const selected: number[] = [];
  for (let lower = 0; lower < ledIndexes.length; lower++) {
    for (let higher = lower + 1; higher < ledIndexes.length; higher++) {
      selected.push(
        profile.colorShiftByLedPair[
          ledPairIndex(
            ledIndexes[lower],
            ledIndexes[higher],
            FOIL_LIGHTING_SINGLE_LED_KEYS.length,
          )
        ] ?? 0,
      );
    }
  }
  return selected.length === 0 ? null : meanOfPairShifts(selected);
}

export function detectFoilFromColorShift(
  litFrames: RgbaImage[],
  unlitFrame: RgbaImage,
  settings: FoilLightingDetectionSettings,
): FoilDetection | null {
  const pairShifts = measureColorShiftByFramePair(litFrames, unlitFrame);
  if (!pairShifts) return null;
  const meanColorShift = meanOfPairShifts(pairShifts);
  const foilScore = meanColorShift / settings.colorShiftThreshold;
  return {
    method: "colorShift",
    foilScore,
    isFoilDetected: foilScore >= 1,
    colorShiftMeasurement: { meanColorShift },
  };
}
