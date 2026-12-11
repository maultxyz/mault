import type {
  OcrReadout,
  OcrRegion,
  OcrRegionReadouts,
  OcrRegionTrace,
} from "@magic-vault/shared";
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
  OcrRgbPixels,
  OcrTextBox,
  OcrTimings,
} from "./interfaces/ocr";
import {
  acceptsLineText,
  anchorRegion,
  lineText,
  regionBox,
  searchWindow,
} from "./ocr-anchor";
import {
  decodeOcrImage,
  emptyOcrTimings,
  rawOcrImage,
  readTextBoxes,
  recognizeRectangle,
} from "./paddle-ocr";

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

function boxesOverlap(a: OcrBox, b: OcrBox): boolean {
  return (
    Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) &&
    Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0)
  );
}

function centerIsInside(box: OcrBox, rectangle: OcrRectangle, image: OcrRgbPixels): boolean {
  const x = ((box.x0 + box.x1) / 2) * image.width;
  const y = ((box.y0 + box.y1) / 2) * image.height;
  return (
    x >= rectangle.left &&
    x <= rectangle.left + rectangle.width &&
    y >= rectangle.top &&
    y <= rectangle.top + rectangle.height
  );
}

async function readRectangleText(
  image: OcrRgbPixels,
  rectangle: OcrRectangle,
  region: OcrRegion,
  textBoxes: OcrTextBox[],
  timings: OcrTimings,
): Promise<string> {
  const lines = toPageLines(textBoxes).filter((line) =>
    acceptsLineText(region, lineText(line)),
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
  const single = await recognizeRectangle(image, rectangle, timings);
  return single &&
    single.confidence >= OCR_MIN_LINE_CONFIDENCE &&
    acceptsLineText(region, single.text)
    ? single.text
    : "";
}

async function rotatedRegionImage(
  image: OcrRgbPixels,
  rectangle: OcrRectangle,
  rotationDegrees: number,
): Promise<OcrRgbPixels> {
  const { data, info } = await rawOcrImage(image)
    .extract(rectangle)
    .rotate(-rotationDegrees, { background: OCR_ROTATION_BACKGROUND })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

async function readRotatedRegionText(
  rotated: OcrRgbPixels,
  region: OcrRegion,
  timings: OcrTimings,
): Promise<string> {
  const fullImage = { left: 0, top: 0, width: rotated.width, height: rotated.height };
  return readRectangleText(
    rotated,
    fullImage,
    region,
    await readTextBoxes(rotated, timings),
    timings,
  );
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
  image: OcrRgbPixels,
  regions: OcrRegion[],
  timings: OcrTimings,
): Promise<OcrTextBox[]> {
  const windows = regions.map(searchWindow);
  const isInSomeWindow = (box: OcrBox) =>
    windows.some((window) => boxesOverlap(box, window));
  const boxes: OcrTextBox[] = [];
  for (const band of regionBands(regions)) {
    const rectangle = boxRectangle(band, image.width, image.height, 0, 0);
    if (rectangle.width <= 0 || rectangle.height <= 0) continue;
    boxes.push(
      ...(await readTextBoxes(image, timings, rectangle, isInSomeWindow)),
    );
  }
  return boxes;
}

function cropPng(image: OcrRgbPixels, rectangle?: OcrRectangle): Promise<Buffer> {
  const pipeline = rawOcrImage(image);
  return (rectangle ? pipeline.extract(rectangle) : pipeline).png().toBuffer();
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

  const image = await decodeOcrImage(buffer);
  const { width, height } = image;
  if (width === 0 || height === 0) return readouts;
  const timings = emptyOcrTimings();
  const bandTextBoxes = await readRegionBandTextBoxes(
    image,
    regions.filter((region) => !region.rotationDegrees),
    timings,
  );
  const lines = toPageLines(bandTextBoxes);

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
      ? await rotatedRegionImage(image, rectangle, region.rotationDegrees)
      : null;
    const text =
      anchorText ??
      (rotated
        ? await readRotatedRegionText(rotated, region, timings)
        : await readRectangleText(
            image,
            rectangle,
            region,
            bandTextBoxes.filter(({ box }) =>
              centerIsInside(box, rectangle, image),
            ),
            timings,
          ));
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
      const crop = rotated
        ? await cropPng(rotated)
        : await cropPng(image, rectangle);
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
  console.log(
    `[ocr-timing] detection=${timings.detectionMs.toFixed(0)}ms (${timings.detectionPasses} passes) recognition=${timings.recognitionMs.toFixed(0)}ms (${timings.recognizedBoxes} boxes)`,
  );
  return readouts;
}

async function readPageLines(buffer: Buffer): Promise<OcrPageLine[]> {
  return toPageLines(
    await readTextBoxes(await decodeOcrImage(buffer), emptyOcrTimings()),
  );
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
