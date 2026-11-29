import {
  PRIZE_PACK_STAMP,
  STAMP_SEARCH_MARGIN,
  STAMP_TEMPLATES,
} from "./constants/card-stamps.constant";
import type {
  DetectedStampOptions,
  LuminanceIntegral,
  StampDetection,
  StampSearchArea,
  StampTemplate,
} from "./interfaces/card-stamps.interface";
import type { PlayingCard } from "./interfaces/card.interface";
import type { PrintingMarkRegion } from "./interfaces/printing-regions.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";
import { PRINTING_REGIONS_BY_GAME_KEY } from "./constants/printing-regions.constant";
import { PRINTED_FOIL_MARKER_BANDS_BY_GAME_KEY } from "./constants/printed-foil-marker.constant";

function luminanceAt(image: RgbaImage, x: number, y: number): number {
  const offset = (y * image.width + x) * 4;
  const redOffset = image.channelOrder === "bgra" ? 2 : 0;
  return (
    0.299 * image.data[offset + redOffset] +
    0.587 * image.data[offset + 1] +
    0.114 * image.data[offset + 2 - redOffset]
  );
}

export function sampleLuminanceGrid(
  image: RgbaImage,
  left: number,
  top: number,
  cellWidth: number,
  cellHeight: number,
  columns: number,
  rows: number,
): number[] {
  const grid: number[] = [];
  for (let row = 0; row < rows; row++) {
    const y0 = Math.max(0, Math.floor((top + row * cellHeight) * image.height));
    const y1 = Math.min(
      image.height,
      Math.max(
        y0 + 1,
        Math.ceil((top + (row + 1) * cellHeight) * image.height),
      ),
    );
    for (let column = 0; column < columns; column++) {
      const x0 = Math.max(
        0,
        Math.floor((left + column * cellWidth) * image.width),
      );
      const x1 = Math.min(
        image.width,
        Math.max(
          x0 + 1,
          Math.ceil((left + (column + 1) * cellWidth) * image.width),
        ),
      );
      let sum = 0;
      let count = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          sum += luminanceAt(image, x, y);
          count++;
        }
      }
      grid.push(count > 0 ? sum / count : 0);
    }
  }
  return grid;
}

function correlationAt(
  scan: number[],
  scanColumns: number,
  offsetColumn: number,
  offsetRow: number,
  template: readonly number[],
  templateColumns: number,
  templateRows: number,
): number {
  const cellCount = templateColumns * templateRows;
  let scanSum = 0;
  let templateSum = 0;
  for (let row = 0; row < templateRows; row++) {
    for (let column = 0; column < templateColumns; column++) {
      scanSum += scan[(row + offsetRow) * scanColumns + column + offsetColumn];
      templateSum += template[row * templateColumns + column];
    }
  }
  const scanMean = scanSum / cellCount;
  const templateMean = templateSum / cellCount;
  let covariance = 0;
  let scanVariance = 0;
  let templateVariance = 0;
  for (let row = 0; row < templateRows; row++) {
    for (let column = 0; column < templateColumns; column++) {
      const scanValue =
        scan[(row + offsetRow) * scanColumns + column + offsetColumn] -
        scanMean;
      const templateValue =
        template[row * templateColumns + column] - templateMean;
      covariance += scanValue * templateValue;
      scanVariance += scanValue * scanValue;
      templateVariance += templateValue * templateValue;
    }
  }
  if (scanVariance === 0 || templateVariance === 0) return 0;
  return covariance / Math.sqrt(scanVariance * templateVariance);
}

function luminanceIntegralOf(image: RgbaImage): LuminanceIntegral {
  const stride = image.width + 1;
  const sums = new Float64Array(stride * (image.height + 1));
  for (let y = 0; y < image.height; y++) {
    let rowSum = 0;
    for (let x = 0; x < image.width; x++) {
      rowSum += luminanceAt(image, x, y);
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + rowSum;
    }
  }
  return { width: image.width, height: image.height, sums };
}

function sampleIntegralGrid(
  integral: LuminanceIntegral,
  left: number,
  top: number,
  cellWidth: number,
  cellHeight: number,
  columns: number,
  rows: number,
  grid: Float64Array,
  columnEdges: Int32Array,
): void {
  const stride = integral.width + 1;
  for (let column = 0; column < columns; column++) {
    const x0 = Math.max(0, Math.floor((left + column * cellWidth) * integral.width));
    columnEdges[column * 2] = x0;
    columnEdges[column * 2 + 1] = Math.min(
      integral.width,
      Math.max(x0 + 1, Math.ceil((left + (column + 1) * cellWidth) * integral.width)),
    );
  }
  let cell = 0;
  for (let row = 0; row < rows; row++) {
    const y0 = Math.max(0, Math.floor((top + row * cellHeight) * integral.height));
    const y1 = Math.min(
      integral.height,
      Math.max(y0 + 1, Math.ceil((top + (row + 1) * cellHeight) * integral.height)),
    );
    for (let column = 0; column < columns; column++) {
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

function searchedStampTemplateScore(
  image: RgbaImage,
  template: StampTemplate,
  searchAreas: readonly StampSearchArea[],
): number {
  const { region } = template;
  const integral = luminanceIntegralOf(image);
  const cellCount = region.gridWidth * region.gridHeight;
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
  const columnEdges = new Int32Array(region.gridWidth * 2);
  let best = -1;
  for (const scale of template.searchScales ?? [1]) {
    const windowWidth = region.width * scale;
    const windowHeight = region.height * scale;
    const cellWidth = windowWidth / region.gridWidth;
    const cellHeight = windowHeight / region.gridHeight;
    for (const area of searchAreas) {
      const lastTop = area.y + Math.max(0, area.height - windowHeight);
      const lastLeft = area.x + Math.max(0, area.width - windowWidth);
      for (let top = area.y; top <= lastTop; top += cellHeight / 2) {
        for (let left = area.x; left <= lastLeft; left += cellWidth / 2) {
          sampleIntegralGrid(
            integral,
            left,
            top,
            cellWidth,
            cellHeight,
            region.gridWidth,
            region.gridHeight,
            grid,
            columnEdges,
          );
          best = Math.max(
            best,
            correlationWithCenteredTemplate(
              grid,
              centeredTemplate,
              templateVariance,
            ),
          );
        }
      }
    }
  }
  return best;
}

function boundsOf(areas: readonly StampSearchArea[]): StampSearchArea {
  const left = Math.min(...areas.map((area) => area.x));
  const top = Math.min(...areas.map((area) => area.y));
  const right = Math.max(...areas.map((area) => area.x + area.width));
  const bottom = Math.max(...areas.map((area) => area.y + area.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function stampTemplateScore(
  image: RgbaImage,
  template: StampTemplate,
): number {
  if (template.searchAreas?.length) {
    return searchedStampTemplateScore(image, template, template.searchAreas);
  }
  const { region } = template;
  const cellWidth = region.width / region.gridWidth;
  const cellHeight = region.height / region.gridHeight;
  const marginColumns = Math.ceil(STAMP_SEARCH_MARGIN / cellWidth);
  const marginRows = Math.ceil(STAMP_SEARCH_MARGIN / cellHeight);
  const columns = region.gridWidth + 2 * marginColumns;
  const rows = region.gridHeight + 2 * marginRows;
  const scan = sampleLuminanceGrid(
    image,
    region.x - marginColumns * cellWidth,
    region.y - marginRows * cellHeight,
    cellWidth,
    cellHeight,
    columns,
    rows,
  );
  let best = -1;
  for (let offsetRow = 0; offsetRow <= rows - region.gridHeight; offsetRow++) {
    for (
      let offsetColumn = 0;
      offsetColumn <= columns - region.gridWidth;
      offsetColumn++
    ) {
      best = Math.max(
        best,
        correlationAt(
          scan,
          columns,
          offsetColumn,
          offsetRow,
          template.values,
          region.gridWidth,
          region.gridHeight,
        ),
      );
    }
  }
  return best;
}

export function detectCardStampRgba(
  image: RgbaImage,
  card: Pick<PlayingCard, "stamps"> | null | undefined,
): StampDetection | null {
  const candidates = STAMP_TEMPLATES.filter((template) =>
    card?.stamps?.includes(template.stamp),
  );
  let best: StampDetection | null = null;
  for (const template of candidates) {
    const score = stampTemplateScore(image, template);
    if (!best || score > best.score) {
      best = {
        stamp: template.stamp,
        score,
        isStampDetected: score >= template.minimumScore,
      };
    }
  }
  return best;
}

export function detectedStampOf(
  stampDetection: StampDetection | null | undefined,
  options: DetectedStampOptions,
): string | null {
  if (!stampDetection?.isStampDetected) return null;
  if (
    stampDetection.stamp === PRIZE_PACK_STAMP &&
    !options.isPrizePackStampDetectionEnabled
  ) {
    return null;
  }
  return stampDetection.stamp;
}

export function cardStampOptionsFor(
  card: Pick<PlayingCard, "stamps"> | null | undefined,
  currentStamp: string | null | undefined,
): string[] {
  const stamps = card?.stamps ?? [];
  return currentStamp && !stamps.includes(currentStamp)
    ? [currentStamp, ...stamps]
    : stamps;
}

export function printingMarkRegionsFor(
  gameKey: string | null | undefined,
  card: Pick<PlayingCard, "stamps"> | null | undefined,
): PrintingMarkRegion[] {
  const printingRegions = gameKey
    ? (PRINTING_REGIONS_BY_GAME_KEY[gameKey] ?? [])
    : [];
  const stampRegions = STAMP_TEMPLATES.filter((template) =>
    card?.stamps?.includes(template.stamp),
  ).map(({ key, region, searchAreas }) => ({
    key,
    ...(searchAreas?.length
      ? boundsOf(searchAreas)
      : { x: region.x, y: region.y, width: region.width, height: region.height }),
  }));
  const foilMarkerBand = gameKey
    ? PRINTED_FOIL_MARKER_BANDS_BY_GAME_KEY[gameKey]
    : undefined;
  const foilMarkerRegions: PrintingMarkRegion[] = foilMarkerBand
    ? [{ key: "foilMarker", ...foilMarkerBand }]
    : [];
  return [
    ...printingRegions.map(({ key, x, y, width, height }) => ({
      key,
      x,
      y,
      width,
      height,
    })),
    ...stampRegions,
    ...foilMarkerRegions,
  ];
}
