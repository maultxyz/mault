import {
  emptyOcrRegionReadouts,
  emptyOcrTimings,
  readOcrRegionsFromPixels,
  readOcrTextBoxes,
  toPageLines,
  type OcrPageLine,
  type OcrRectangle,
  type OcrRegion,
  type OcrRegionReadouts,
  type OcrRegionTrace,
  type OcrRgbPixels,
} from "@magic-vault/shared";
import { OCR_QUEUE_MAX_WAITING_SCAN_JOBS } from "./constants/ocr";
import { decodeOcrImage, getPaddleOcrEngine, rawOcrImage } from "./paddle-ocr";

const waitingScanJobs: Array<() => Promise<void>> = [];
const waitingBackgroundJobs: Array<() => Promise<void>> = [];
let isRunningJob = false;

function cropPng(image: OcrRgbPixels, rectangle?: OcrRectangle): Promise<Buffer> {
  const pipeline = rawOcrImage(image);
  return (rectangle ? pipeline.extract(rectangle) : pipeline).png().toBuffer();
}

async function readRegions(
  buffer: Buffer,
  regions: OcrRegion[],
  trace?: OcrRegionTrace[],
): Promise<OcrRegionReadouts> {
  if (regions.length === 0) return emptyOcrRegionReadouts();
  const image = await decodeOcrImage(buffer);
  if (image.width === 0 || image.height === 0) return emptyOcrRegionReadouts();
  const timings = emptyOcrTimings();
  const readouts = await readOcrRegionsFromPixels(
    await getPaddleOcrEngine(),
    image,
    regions,
    timings,
    trace
      ? async (readRegion, { rectangle, rotated, anchorText, text }) => {
          const crop = rotated ? await cropPng(rotated) : await cropPng(image, rectangle);
          trace.push({
            ...readRegion,
            anchorText,
            imageDataUrl: `data:image/png;base64,${crop.toString("base64")}`,
            text,
          });
        }
      : undefined,
  );
  console.log(
    `[ocr-timing] detection=${timings.detectionMs.toFixed(0)}ms (${timings.detectionPasses} passes) recognition=${timings.recognitionMs.toFixed(0)}ms (${timings.recognizedBoxes} boxes)`,
  );
  return readouts;
}

async function readPageLines(buffer: Buffer): Promise<OcrPageLine[]> {
  const image = await decodeOcrImage(buffer);
  if (image.width === 0 || image.height === 0) return [];
  return toPageLines(
    await readOcrTextBoxes(await getPaddleOcrEngine(), image, emptyOcrTimings()),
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
