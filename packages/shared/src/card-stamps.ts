import {
  DEFAULT_STAMP_GAME_KEY,
  EDITION_STAMP_GAME_KEYS,
  STAMP_SEARCH_MARGIN,
  STAMP_TEMPLATES,
  WHOLE_IMAGE_CARD_FRAME,
} from "./constants/card-stamps.constant";
import type {
  CardFrame,
  StampDetection,
  StampedCard,
  StampTemplate,
} from "./interfaces/card-stamps.interface";
import type { PlayingCard } from "./interfaces/card.interface";
import type { FeatureFlagKey } from "./interfaces/feature-flags.interface";
import type { CardStampLabelKeys } from "./interfaces/token-backs.interface";
import type { PrintingMarkRegion } from "./interfaces/printing-regions.interface";
import type { RgbaImage } from "./interfaces/vision-model.interface";
import { yellowBorderFrame } from "./yellow-card-border";
import { PRINTING_REGIONS_BY_GAME_KEY } from "./constants/printing-regions.constant";
import { PRINTED_FOIL_MARKER_BANDS_BY_GAME_KEY } from "./constants/printed-foil-marker.constant";

function luminanceAt(image: RgbaImage, x: number, y: number): number {
  const offset = (y * image.width + x) * 4;
  const [red, green, blue] =
    image.channelOrder === "bgra"
      ? [image.data[offset + 2], image.data[offset + 1], image.data[offset]]
      : [image.data[offset], image.data[offset + 1], image.data[offset + 2]];
  return 0.299 * red + 0.587 * green + 0.114 * blue;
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

function withoutRowMeans(values: readonly number[], columns: number): number[] {
  const rowMeans: number[] = [];
  for (let start = 0; start < values.length; start += columns) {
    let sum = 0;
    for (let cell = start; cell < start + columns; cell++) sum += values[cell];
    rowMeans.push(sum / columns);
  }
  return values.map((value, cell) => value - rowMeans[Math.floor(cell / columns)]);
}

function printedTextCorrelationAt(
  scan: number[],
  scanColumns: number,
  offsetColumn: number,
  offsetRow: number,
  template: number[],
  templateNorm: number,
  columns: number,
): number {
  let covariance = 0;
  let scanVariance = 0;
  for (let start = 0, row = offsetRow; start < template.length; start += columns, row++) {
    const scanStart = row * scanColumns + offsetColumn;
    let rowSum = 0;
    for (let column = 0; column < columns; column++) {
      const value = scan[scanStart + column];
      rowSum += value;
      scanVariance += value * value;
      covariance += value * template[start + column];
    }
    scanVariance -= (rowSum * rowSum) / columns;
  }
  return scanVariance > 0 && templateNorm > 0
    ? Math.abs(covariance) / (Math.sqrt(scanVariance) * templateNorm)
    : 0;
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

function scoreInFrame(image: RgbaImage, template: StampTemplate, frame: CardFrame): number {
  const { region } = template;
  const searchMargin = template.searchMargin ?? STAMP_SEARCH_MARGIN;
  const cellWidth = (region.width / region.gridWidth) * frame.width;
  const cellHeight = (region.height / region.gridHeight) * frame.height;
  const marginColumns = Math.ceil(searchMargin / cellWidth);
  const marginRows = Math.ceil(searchMargin / cellHeight);
  const columns = region.gridWidth + 2 * marginColumns;
  const rows = region.gridHeight + 2 * marginRows;
  const scan = sampleLuminanceGrid(
    image,
    frame.x + region.x * frame.width - marginColumns * cellWidth,
    frame.y + region.y * frame.height - marginRows * cellHeight,
    cellWidth,
    cellHeight,
    columns,
    rows,
  );
  const printedText = template.isPrintedText
    ? withoutRowMeans(template.values, region.gridWidth)
    : null;
  const printedTextNorm = printedText ? Math.hypot(...printedText) : 0;
  let best = -1;
  for (let offsetRow = 0; offsetRow <= 2 * marginRows; offsetRow++) {
    for (let offsetColumn = 0; offsetColumn <= 2 * marginColumns; offsetColumn++) {
      best = Math.max(
        best,
        printedText
          ? printedTextCorrelationAt(
              scan,
              columns,
              offsetColumn,
              offsetRow,
              printedText,
              printedTextNorm,
              region.gridWidth,
            )
          : correlationAt(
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

export function stampTemplateScore(
  image: RgbaImage,
  template: StampTemplate,
  frame: CardFrame = WHOLE_IMAGE_CARD_FRAME,
): number {
  return Math.max(
    ...(template.searchScales ?? [1]).map((scale) =>
      scoreInFrame(image, template, {
        x: frame.x + (frame.width * (1 - scale)) / 2,
        y: frame.y + (frame.height * (1 - scale)) / 2,
        width: frame.width * scale,
        height: frame.height * scale,
      }),
    ),
  );
}

function stampTemplatesFor(
  card: StampedCard | null | undefined,
): StampTemplate[] {
  return STAMP_TEMPLATES.filter(
    (template) =>
      !!card?.stamps?.includes(template.stamp) &&
      (card.gameKey || DEFAULT_STAMP_GAME_KEY) === template.gameKey &&
      !(template.isOnlyOnCardsWithoutHp && card.toughness),
  );
}

export function hasDetectableStamp(
  card: StampedCard | null | undefined,
  isYugiohEditionDetectionEnabled: boolean,
): boolean {
  if (usesEditionStamps(card) && !isYugiohEditionDetectionEnabled) return false;
  return stampTemplatesFor(card).length > 0;
}

export function usesEditionStamps(
  card: Pick<PlayingCard, "gameKey"> | null | undefined,
): boolean {
  return !!card?.gameKey && EDITION_STAMP_GAME_KEYS.includes(card.gameKey);
}

export function detectCardStampRgba(
  image: RgbaImage,
  card: StampedCard | null | undefined,
): StampDetection | null {
  const candidates = stampTemplatesFor(card);
  const yellowFrame = candidates.some((template) => template.hasYellowBorder)
    ? yellowBorderFrame(image)
    : WHOLE_IMAGE_CARD_FRAME;
  let best: StampDetection | null = null;
  let bestScoreMargin = -Infinity;
  for (const template of candidates) {
    const score = stampTemplateScore(
      image,
      template,
      template.hasYellowBorder ? yellowFrame : WHOLE_IMAGE_CARD_FRAME,
    );
    const scoreMargin = score - template.minimumScore;
    if (scoreMargin > bestScoreMargin) {
      bestScoreMargin = scoreMargin;
      best = {
        stamp: template.stamp,
        score,
        isStampDetected: score >= template.minimumScore,
        gameKey: template.gameKey,
      };
    }
  }
  return best;
}

export function detectedStampOf(
  stampDetection: StampDetection | null | undefined,
  isYugiohEditionDetectionEnabled: boolean,
): string | null {
  if (!stampDetection?.isStampDetected) return null;
  if (usesEditionStamps(stampDetection) && !isYugiohEditionDetectionEnabled) return null;
  return stampDetection.stamp;
}

export function detectsYugiohEditions(
  featureFlags: Partial<Record<FeatureFlagKey, boolean>> | null | undefined,
): boolean {
  return featureFlags?.yugiohEditions === true && featureFlags.yugiohEditionDetection === true;
}

export function cardStampLabelKeys(
  card: Pick<PlayingCard, "gameKey" | "tokenBacks"> | null | undefined,
): CardStampLabelKeys {
  if (card?.tokenBacks?.length) return { label: "tokenBackLabel", none: "tokenBackNone" };
  return usesEditionStamps(card)
    ? { label: "edition", none: "editionNone" }
    : { label: "stamp", none: "stampNone" };
}

export function cardStampOptionsFor(
  card: Pick<PlayingCard, "stamps" | "gameKey" | "tokenBacks"> | null | undefined,
  currentStamp: string | null | undefined,
  areEditionsEnabled: boolean,
  areTokenBacksEnabled = false,
): string[] {
  const tokenBacks = areTokenBacksEnabled
    ? (card?.tokenBacks ?? []).map((tokenBack) => tokenBack.name)
    : [];
  const stamps = [
    ...(usesEditionStamps(card) && !areEditionsEnabled ? [] : (card?.stamps ?? [])),
    ...tokenBacks,
  ];
  return currentStamp && !stamps.includes(currentStamp)
    ? [currentStamp, ...stamps]
    : stamps;
}

export function printingMarkRegionsFor(
  gameKey: string | null | undefined,
  card: StampedCard | null | undefined,
): PrintingMarkRegion[] {
  const printingRegions = gameKey
    ? (PRINTING_REGIONS_BY_GAME_KEY[gameKey] ?? [])
    : [];
  const stampTemplates = stampTemplatesFor(
    card ? { ...card, gameKey: card.gameKey ?? gameKey ?? undefined } : card,
  );
  const stampRegions = stampTemplates
    .filter(
      ({ key }, index) =>
        stampTemplates.findIndex((template) => template.key === key) === index,
    )
    .map(({ key, region }) => ({
      key,
      x: region.x,
      y: region.y,
      width: region.width,
      height: region.height,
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
