import type {
  OcrReadout,
  OcrRegion,
  OcrRegionTrace,
} from "@magic-vault/shared";
import { sharpImage } from "./sharp-image";
import {
  OCR_DETECTION_BAND_PADDING_Y,
  OCR_MIN_LINE_CONFIDENCE,
  OCR_QUEUE_MAX_WAITING_SCAN_JOBS,
  OCR_ROTATION_BACKGROUND,
  PADDLE_OCR_SAME_LINE_MAX_GAP_RATIO,
  PADDLE_OCR_SAME_LINE_MIN_OVERLAP,
  REGION_MARGIN_X,
  REGION_MARGIN_Y,
} from "./constants/ocr";
import type {
  OcrBox,
  OcrPageLine,
  OcrPageWord,
} from "./interfaces/ocr-calibration";
import type {
  OcrRectangle,
  OcrRegionLocation,
  OcrRegionReadouts,
  OcrTextBox,
  RotatedOcrImage,
} from "./interfaces/ocr";
import {
  acceptsLineText,
  anchorRegion,
  lineText,
  regionBox,
  searchWindow,
} from "./ocr-anchor";
import { readTextBoxes, recognizeRectangle } from "./paddle-ocr";

const waitingScanJobs: Array<() => Promise<void>> = [];
const waitingBackgroundJobs: Array<() => Promise<void>> = [];
let isRunningJob = false;

function boxRectangle(
  box: OcrBox,
  imageWidth: number,
  imageHeight: number,
  marginX: number,
  marginY: number,
): OcrRectangle {
  const left = Math.max(0, Math.round((box.x0 - marginX) * imageWidth));
  const top = Math.max(0, Math.round((box.y0 - marginY) * imageHeight));
  const right = Math.min(imageWidth, Math.round((box.x1 + marginX) * imageWidth));
  const bottom = Math.min(
    imageHeight,
    Math.round((box.y1 + marginY) * imageHeight),
  );
  return { left, top, width: right - left, height: bottom - top };
}

function wordsOf({ box, text }: OcrTextBox): OcrPageWord[] {
  const width = box.x1 - box.x0;
  const words: OcrPageWord[] = [];
  for (const match of text.matchAll(/\S+/g)) {
    const start = match.index / text.length;
    const end = (match.index + match[0].length) / text.length;
    words.push({
      text: match[0],
      box: { ...box, x0: box.x0 + start * width, x1: box.x0 + end * width },
    });
  }
  return words;
}

function verticalOverlap(a: OcrBox, b: OcrBox): number {
  const overlap = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return overlap / Math.min(a.y1 - a.y0, b.y1 - b.y0);
}

function joinsLine(line: OcrPageLine, box: OcrBox): boolean {
  const lineHeight = line.box.y1 - line.box.y0;
  return (
    verticalOverlap(line.box, box) >= PADDLE_OCR_SAME_LINE_MIN_OVERLAP &&
    box.x0 - line.box.x1 <= lineHeight * PADDLE_OCR_SAME_LINE_MAX_GAP_RATIO
  );
}

export function toPageLines(textBoxes: OcrTextBox[]): OcrPageLine[] {
  const lines: OcrPageLine[] = [];
  const confident = textBoxes
    .filter((textBox) => textBox.confidence >= OCR_MIN_LINE_CONFIDENCE)
    .sort((a, b) => a.box.x0 - b.box.x0);
  for (const textBox of confident) {
    const words = wordsOf(textBox);
    if (words.length === 0) continue;
    const line = lines.find((candidate) => joinsLine(candidate, textBox.box));
    if (!line) {
      lines.push({ words, box: textBox.box });
      continue;
    }
    line.words.push(...words);
    line.box = {
      x0: Math.min(line.box.x0, textBox.box.x0),
      y0: Math.min(line.box.y0, textBox.box.y0),
      x1: Math.max(line.box.x1, textBox.box.x1),
      y1: Math.max(line.box.y1, textBox.box.y1),
    };
  }
  return lines.sort((a, b) => a.box.y0 - b.box.y0 || a.box.x0 - b.box.x0);
}

async function readRectangleText(
  buffer: Buffer,
  rectangle: OcrRectangle,
  region: OcrRegion,
): Promise<string> {
  const lines = toPageLines(await readTextBoxes(buffer, rectangle)).filter(
    (line) => acceptsLineText(region, lineText(line)),
  );
  if (lines.length > 0) {
    return region.multiline
      ? lines.map(lineText).join("\n")
      : lineText(
          lines.reduce((widest, line) =>
            line.box.x1 - line.box.x0 > widest.box.x1 - widest.box.x0
              ? line
              : widest,
          ),
        );
  }
  if (region.multiline) return "";
  const single = await recognizeRectangle(buffer, rectangle);
  return single &&
    single.confidence >= OCR_MIN_LINE_CONFIDENCE &&
    acceptsLineText(region, single.text)
    ? single.text
    : "";
}

async function rotatedRegionImage(
  buffer: Buffer,
  rectangle: OcrRectangle,
  rotationDegrees: number,
): Promise<RotatedOcrImage> {
  const { data, info } = await sharpImage(buffer)
    .extract(rectangle)
    .rotate(-rotationDegrees, { background: OCR_ROTATION_BACKGROUND })
    .png()
    .toBuffer({ resolveWithObject: true });
  return {
    buffer: data,
    rectangle: { left: 0, top: 0, width: info.width, height: info.height },
  };
}

function locateRegion(
  region: OcrRegion,
  lines: OcrPageLine[],
): OcrRegionLocation {
  if (region.rotationDegrees) {
    return { box: regionBox(region), anchored: false, anchorText: null };
  }
  const anchor = anchorRegion(region, lines);
  return anchor
    ? { box: anchor.box, anchored: true, anchorText: anchor.text }
    : { box: regionBox(region), anchored: false, anchorText: null };
}

function regionBands(regions: OcrRegion[]): OcrBox[] {
  const windows = regions
    .map(searchWindow)
    .sort((a, b) => a.y0 - b.y0);
  const bands: OcrBox[] = [];
  for (const window of windows) {
    const y0 = Math.max(0, window.y0 - OCR_DETECTION_BAND_PADDING_Y);
    const y1 = Math.min(1, window.y1 + OCR_DETECTION_BAND_PADDING_Y);
    const last = bands[bands.length - 1];
    if (last && y0 <= last.y1) {
      last.y1 = Math.max(last.y1, y1);
    } else {
      bands.push({ x0: 0, y0, x1: 1, y1 });
    }
  }
  return bands;
}

async function readRegionBandTextBoxes(
  buffer: Buffer,
  regions: OcrRegion[],
  width: number,
  height: number,
): Promise<OcrTextBox[]> {
  const boxes: OcrTextBox[] = [];
  for (const band of regionBands(regions)) {
    const rectangle = boxRectangle(band, width, height, 0, 0);
    if (rectangle.width <= 0 || rectangle.height <= 0) continue;
    boxes.push(...(await readTextBoxes(buffer, rectangle)));
  }
  return boxes;
}

function emptyReadout(): OcrReadout {
  return { name: "", setLine: "", number: "", language: "" };
}

async function readRegions(
  buffer: Buffer,
  regions: OcrRegion[],
  trace?: OcrRegionTrace[],
): Promise<OcrRegionReadouts> {
  const readouts: OcrRegionReadouts = {
    primary: emptyReadout(),
    fallback: emptyReadout(),
    regions: [],
  };
  if (regions.length === 0) return readouts;

  const { width = 0, height = 0 } = await sharpImage(buffer).metadata();
  if (width === 0 || height === 0) return readouts;
  const lines = toPageLines(
    await readRegionBandTextBoxes(
      buffer,
      regions.filter((region) => !region.rotationDegrees),
      width,
      height,
    ),
  );

  for (const region of regions) {
    const { box, anchored, anchorText } = locateRegion(region, lines);
    const rectangle = boxRectangle(
      box,
      width,
      height,
      REGION_MARGIN_X,
      REGION_MARGIN_Y,
    );
    if (rectangle.width <= 0 || rectangle.height <= 0) continue;
    const rotated = region.rotationDegrees
      ? await rotatedRegionImage(buffer, rectangle, region.rotationDegrees)
      : null;
    const text =
      anchorText ??
      (rotated
        ? await readRectangleText(rotated.buffer, rotated.rectangle, region)
        : await readRectangleText(buffer, rectangle, region));
    const readRegion = {
      field: region.field,
      fallback: !!region.fallback,
      anchored,
      box: {
        x0: rectangle.left / width,
        y0: rectangle.top / height,
        x1: (rectangle.left + rectangle.width) / width,
        y1: (rectangle.top + rectangle.height) / height,
      },
    };
    readouts.regions.push(readRegion);
    if (trace) {
      const crop =
        rotated?.buffer ??
        (await sharpImage(buffer).extract(rectangle).png().toBuffer());
      trace.push({
        ...readRegion,
        anchorText,
        imageDataUrl: `data:image/png;base64,${crop.toString("base64")}`,
        text,
      });
    }
    const readout = region.fallback ? readouts.fallback : readouts.primary;
    readout[region.field] = readout[region.field]
      ? `${readout[region.field]}\n${text}`
      : text;
  }
  return readouts;
}

async function readPageLines(buffer: Buffer): Promise<OcrPageLine[]> {
  return toPageLines(await readTextBoxes(buffer));
}

export class OcrBusyError extends Error {
  constructor() {
    super("Text reading is busy.");
    this.name = "OcrBusyError";
  }
}

function runNextJob(): void {
  if (isRunningJob) return;
  const next = waitingScanJobs.shift() ?? waitingBackgroundJobs.shift();
  if (!next) return;
  isRunningJob = true;
  void next().finally(() => {
    isRunningJob = false;
    runNextJob();
  });
}

function enqueue<T>(
  task: () => Promise<T>,
  isLiveScan = false,
): Promise<T> {
  if (isLiveScan && waitingScanJobs.length >= OCR_QUEUE_MAX_WAITING_SCAN_JOBS) {
    return Promise.reject(new OcrBusyError());
  }
  return new Promise<T>((resolve, reject) => {
    (isLiveScan ? waitingScanJobs : waitingBackgroundJobs).push(() => Promise.resolve().then(task).then(resolve, reject));
    runNextJob();
  });
}

export function ocrRegions(
  buffer: Buffer,
  regions: OcrRegion[],
  trace?: OcrRegionTrace[],
  refusesWhenBusy = false,
): Promise<OcrRegionReadouts> {
  return enqueue(() => readRegions(buffer, regions, trace), refusesWhenBusy);
}

export function ocrPageLines(buffer: Buffer): Promise<OcrPageLine[]> {
  return enqueue(() => readPageLines(buffer));
}
