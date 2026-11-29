import {
  PLAY_POKEMON_STAMP_CARD_HEIGHT_PX,
  PLAY_POKEMON_STAMP_CARD_WIDTH_PX,
  PLAY_POKEMON_STAMP_GAME_KEYS,
  PLAY_POKEMON_STAMP_TEMPLATE,
} from "./constants/play-pokemon-stamp.constant";
import type { PlayPokemonStampLuminanceIntegral } from "./interfaces/play-pokemon-stamp.interface";
import type { ScanOrientation } from "./interfaces/scan-identify.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";
import { rotateRgba180, warpRgba, wholeImageHomography } from "./vision";

function luminanceIntegralOf(image: RgbaImage): PlayPokemonStampLuminanceIntegral {
  const stride = image.width + 1;
  const sums = new Float64Array(stride * (image.height + 1));
  const redOffset = image.channelOrder === "bgra" ? 2 : 0;
  for (let y = 0; y < image.height; y++) {
    let rowSum = 0;
    for (let x = 0; x < image.width; x++) {
      const offset = (y * image.width + x) * 4;
      rowSum +=
        0.299 * image.data[offset + redOffset] +
        0.587 * image.data[offset + 1] +
        0.114 * image.data[offset + 2 - redOffset];
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + rowSum;
    }
  }
  return { width: image.width, height: image.height, sums };
}

function sampleIntegralGrid(
  integral: PlayPokemonStampLuminanceIntegral,
  left: number,
  top: number,
  cellWidth: number,
  cellHeight: number,
  grid: Float64Array,
  columnEdges: Int32Array,
): void {
  const { gridWidth, gridHeight } = PLAY_POKEMON_STAMP_TEMPLATE;
  const stride = integral.width + 1;
  for (let column = 0; column < gridWidth; column++) {
    const x0 = Math.max(0, Math.floor((left + column * cellWidth) * integral.width));
    columnEdges[column * 2] = x0;
    columnEdges[column * 2 + 1] = Math.min(
      integral.width,
      Math.max(x0 + 1, Math.ceil((left + (column + 1) * cellWidth) * integral.width)),
    );
  }
  let cell = 0;
  for (let row = 0; row < gridHeight; row++) {
    const y0 = Math.max(0, Math.floor((top + row * cellHeight) * integral.height));
    const y1 = Math.min(
      integral.height,
      Math.max(y0 + 1, Math.ceil((top + (row + 1) * cellHeight) * integral.height)),
    );
    for (let column = 0; column < gridWidth; column++) {
      const x0 = columnEdges[column * 2];
      const x1 = columnEdges[column * 2 + 1];
      const area = (x1 - x0) * (y1 - y0);
      grid[cell++] =
        area > 0
          ? (integral.sums[y1 * stride + x1] -
              integral.sums[y0 * stride + x1] -
              integral.sums[y1 * stride + x0] +
              integral.sums[y0 * stride + x0]) /
            area
          : 0;
    }
  }
}

function correlationWithCenteredTemplate(
  grid: Float64Array,
  centeredTemplate: Float64Array,
  templateVariance: number,
): number {
  let gridSum = 0;
  for (let cell = 0; cell < grid.length; cell++) gridSum += grid[cell];
  const gridMean = gridSum / grid.length;
  let covariance = 0;
  let gridVariance = 0;
  for (let cell = 0; cell < grid.length; cell++) {
    const gridValue = grid[cell] - gridMean;
    covariance += gridValue * centeredTemplate[cell];
    gridVariance += gridValue * gridValue;
  }
  if (gridVariance === 0 || templateVariance === 0) return 0;
  return covariance / Math.sqrt(gridVariance * templateVariance);
}

export function playPokemonStampScore(uprightCard: RgbaImage): number {
  const template = PLAY_POKEMON_STAMP_TEMPLATE;
  const integral = luminanceIntegralOf(uprightCard);
  const cellCount = template.gridWidth * template.gridHeight;
  const templateMean =
    template.values.reduce((sum, value) => sum + value, 0) / cellCount;
  const centeredTemplate = Float64Array.from(
    template.values,
    (value) => value - templateMean,
  );
  const templateVariance = centeredTemplate.reduce(
    (sum, value) => sum + value * value,
    0,
  );
  const grid = new Float64Array(cellCount);
  const columnEdges = new Int32Array(template.gridWidth * 2);
  let best = -1;
  for (const scale of template.searchScales) {
    const windowWidth = template.width * scale;
    const windowHeight = template.height * scale;
    const cellWidth = windowWidth / template.gridWidth;
    const cellHeight = windowHeight / template.gridHeight;
    for (const area of template.searchAreas) {
      const lastTop = area.y + Math.max(0, area.height - windowHeight);
      const lastLeft = area.x + Math.max(0, area.width - windowWidth);
      for (let top = area.y; top <= lastTop; top += cellHeight / 2) {
        for (let left = area.x; left <= lastLeft; left += cellWidth / 2) {
          sampleIntegralGrid(integral, left, top, cellWidth, cellHeight, grid, columnEdges);
          best = Math.max(
            best,
            correlationWithCenteredTemplate(grid, centeredTemplate, templateVariance),
          );
        }
      }
    }
  }
  return best;
}

export function playPokemonStampFromScore(score: number): boolean | null {
  if (score >= PLAY_POKEMON_STAMP_TEMPLATE.presentMinimumScore) return true;
  if (score <= PLAY_POKEMON_STAMP_TEMPLATE.absentMaximumScore) return false;
  return null;
}

export function detectPlayPokemonStamp(
  image: RgbaImage,
  homography: number[],
  gameKey: string | null | undefined,
  orientation: ScanOrientation,
): boolean | null {
  if (!gameKey || !PLAY_POKEMON_STAMP_GAME_KEYS.includes(gameKey)) return null;
  const card = warpRgba(
    image,
    homography,
    PLAY_POKEMON_STAMP_CARD_WIDTH_PX,
    PLAY_POKEMON_STAMP_CARD_HEIGHT_PX,
  );
  return playPokemonStampFromScore(
    playPokemonStampScore(orientation === "rotated" ? rotateRgba180(card) : card),
  );
}

export function detectPlayPokemonStampRgba(
  uprightCard: RgbaImage,
  gameKey: string | null | undefined,
): boolean | null {
  return detectPlayPokemonStamp(
    uprightCard,
    wholeImageHomography(uprightCard),
    gameKey,
    "upright",
  );
}
