import {
  FOIL_COLOR_SHIFT_MAP_COLORS,
  FOIL_COLOR_SHIFT_MAP_DEFAULT_FULL_SCALE,
  FOIL_COLOR_SHIFT_MAP_FULL_SCALE_THRESHOLDS,
  FOIL_COLOR_SHIFT_MAP_HALF_VISIBLE_WEIGHT,
  FOIL_FINISH_REGION_MIN_RATIO,
  FOIL_FINISH_REGIONS_BY_GAME_KEY,
} from "./constants/foil-lighting.constant";
import { finishFamily } from "./card-finishes";
import type { PlayingCard } from "./interfaces/card.interface";
import type { FoilDetection } from "./interfaces/foil-detection.interface";
import type {
  FoilColorShiftMap,
  FoilFinishRegionBounds,
  FoilFinishRegionReading,
  FoilFinishRegions,
} from "./interfaces/foil-lighting.interface";
import type { ScanOrientation } from "./interfaces/scan-identify.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";

function rotatedBounds(bounds: FoilFinishRegionBounds): FoilFinishRegionBounds {
  return {
    left: 1 - bounds.right,
    right: 1 - bounds.left,
    top: 1 - bounds.bottom,
    bottom: 1 - bounds.top,
  };
}

function meanColorShiftWithin(
  map: FoilColorShiftMap,
  bounds: FoilFinishRegionBounds,
): number {
  let weightedShiftSum = 0;
  let weightSum = 0;
  const right = Math.round(bounds.right * map.width);
  const bottom = Math.round(bounds.bottom * map.height);
  for (let y = Math.round(bounds.top * map.height); y < bottom; y++) {
    for (let x = Math.round(bounds.left * map.width); x < right; x++) {
      const pixelIndex = y * map.width + x;
      weightedShiftSum += map.weightedShifts[pixelIndex];
      weightSum += map.weights[pixelIndex];
    }
  }
  return weightSum === 0 ? 0 : weightedShiftSum / weightSum;
}

export function readFoilFinishRegions(
  map: FoilColorShiftMap,
  regions: FoilFinishRegions,
  orientation: ScanOrientation,
  colorShiftThreshold: number,
): FoilFinishRegionReading {
  const oriented = (bounds: FoilFinishRegionBounds) =>
    orientation === "rotated" ? rotatedBounds(bounds) : bounds;
  const artColorShift = meanColorShiftWithin(map, oriented(regions.art));
  const outsideArtColorShift = meanColorShiftWithin(
    map,
    oriented(regions.outsideArt),
  );
  const isFoilRegion = (colorShift: number, otherColorShift: number) =>
    colorShift >= colorShiftThreshold &&
    colorShift >= otherColorShift * FOIL_FINISH_REGION_MIN_RATIO;
  return {
    artColorShift,
    outsideArtColorShift,
    foilRegion: isFoilRegion(artColorShift, outsideArtColorShift)
      ? "art"
      : isFoilRegion(outsideArtColorShift, artColorShift)
        ? "outsideArt"
        : null,
  };
}

export function finishRegionsForCard(
  card: Pick<PlayingCard, "foilTypes">,
  gameKey: string | null | undefined,
): FoilFinishRegions | null {
  const regions = gameKey ? FOIL_FINISH_REGIONS_BY_GAME_KEY[gameKey] : undefined;
  if (!regions) return null;
  const families = (card.foilTypes ?? []).map(finishFamily);
  return Object.values(regions.finishByRegion).every((finish) =>
    families.includes(finish),
  )
    ? regions
    : null;
}

export function finishFromFoilRegion(
  card: Pick<PlayingCard, "foilTypes">,
  gameKey: string | null | undefined,
  foilDetection: FoilDetection | null | undefined,
  orientation: ScanOrientation,
): string | null {
  const foilRegion =
    foilDetection?.colorShiftMeasurement?.finishRegionsByOrientation?.[orientation]
      .foilRegion;
  if (!foilRegion) return null;
  return finishRegionsForCard(card, gameKey)?.finishByRegion[foilRegion] ?? null;
}

function mapColorAt(share: number): [number, number, number] {
  const position =
    Math.min(Math.max(share, 0), 1) * (FOIL_COLOR_SHIFT_MAP_COLORS.length - 1);
  const lowerIndex = Math.min(
    Math.floor(position),
    FOIL_COLOR_SHIFT_MAP_COLORS.length - 2,
  );
  const lower = FOIL_COLOR_SHIFT_MAP_COLORS[lowerIndex];
  const upper = FOIL_COLOR_SHIFT_MAP_COLORS[lowerIndex + 1];
  const blend = position - lowerIndex;
  return [
    lower[0] + (upper[0] - lower[0]) * blend,
    lower[1] + (upper[1] - lower[1]) * blend,
    lower[2] + (upper[2] - lower[2]) * blend,
  ];
}

export function foilColorShiftMapImage(
  map: FoilColorShiftMap,
  colorShiftThreshold?: number,
): RgbaImage {
  const fullScale = colorShiftThreshold
    ? colorShiftThreshold * FOIL_COLOR_SHIFT_MAP_FULL_SCALE_THRESHOLDS
    : FOIL_COLOR_SHIFT_MAP_DEFAULT_FULL_SCALE;
  const data = new Uint8ClampedArray(map.width * map.height * 4);
  for (let pixelIndex = 0; pixelIndex < map.weights.length; pixelIndex++) {
    const colorShift =
      map.weightedShifts[pixelIndex] /
      (map.weights[pixelIndex] + FOIL_COLOR_SHIFT_MAP_HALF_VISIBLE_WEIGHT);
    data.set([...mapColorAt(colorShift / fullScale), 255], pixelIndex * 4);
  }
  return { width: map.width, height: map.height, data };
}
