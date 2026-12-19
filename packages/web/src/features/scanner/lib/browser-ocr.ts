import { BROWSER_OCR_READ_TIMEOUT_MS } from "@/lib/constants/scanner";
import type {
  BrowserOcrWorkerMessage,
  BrowserOcrWorkerRequest,
  PendingBrowserOcrRead,
} from "@/lib/interfaces/scanner";
import {
  OCR_REGIONS_BY_GAME_KEY,
  PADDLE_OCR_DETECTION_MODEL,
  PADDLE_OCR_DICTIONARY,
  PADDLE_OCR_RECOGNITION_MODEL,
  type OcrRegionReadouts,
} from "@magic-vault/shared";
import { fetchPinnedModel } from "./model-fetch";
import { getOnnxRuntimeFailure } from "./onnx-runtime";
import { createLocalVisionRecovery } from "./local-vision-recovery";

let isEnabled = false;
let hasFailed = false;
const readRecovery = createLocalVisionRecovery("browserTextReading");

class BrowserOcrReadTimeoutError extends Error {}
let worker: Worker | null = null;
let isWorkerReady = false;
let nextReadId = 1;
const pendingReads = new Map<number, PendingBrowserOcrRead>();

export function setBrowserCardTextReading(enabled: boolean): void {
  isEnabled = enabled;
}

export function browserReadsCardText(): boolean {
  return (
    isEnabled &&
    !hasFailed &&
    readRecovery.isAvailable() &&
    !getOnnxRuntimeFailure() &&
    typeof Worker !== "undefined"
  );
}

function stopWorker(error: unknown): void {
  isWorkerReady = false;
  worker?.terminate();
  worker = null;
  const failure = error instanceof Error ? error : new Error(String(error));
  for (const pending of pendingReads.values()) pending.reject(failure);
  pendingReads.clear();
}

function stopAfterFailure(error: unknown): void {
  if (hasFailed) return;
  console.warn("[browser-ocr] text reading in the browser failed, the server reads the text:", error);
  hasFailed = true;
  stopWorker(error);
  readRecovery.stop();
}

function pauseAfterTimeout(error: BrowserOcrReadTimeoutError): void {
  console.warn("[browser-ocr] text reading in the browser took too long, the server reads the text for now:", error);
  stopWorker(error);
  readRecovery.recordFailure();
}

function handleMessage(message: BrowserOcrWorkerMessage): void {
  if (message.type === "ready") {
    isWorkerReady = true;
    return;
  }
  if (message.type === "init-error") {
    stopAfterFailure(new Error(message.message));
    return;
  }
  const pending = pendingReads.get(message.readId);
  if (!pending) return;
  pendingReads.delete(message.readId);
  if (message.type === "result") pending.resolve(message.readouts);
  else pending.reject(new Error(message.message));
}

async function startWorker(): Promise<void> {
  const [detectionModel, recognitionModel, dictionary] = await Promise.all([
    fetchPinnedModel(PADDLE_OCR_DETECTION_MODEL),
    fetchPinnedModel(PADDLE_OCR_RECOGNITION_MODEL),
    fetchPinnedModel(PADDLE_OCR_DICTIONARY),
  ]);
  if (hasFailed) return;
  worker = new Worker(new URL("./browser-ocr.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (event: MessageEvent<BrowserOcrWorkerMessage>) => handleMessage(event.data);
  worker.onerror = () => stopAfterFailure(new Error("The text reading worker stopped unexpectedly."));
  const request: BrowserOcrWorkerRequest = {
    type: "init",
    detectionModel,
    recognitionModel,
    dictionary,
  };
  worker.postMessage(request, [detectionModel, recognitionModel, dictionary]);
}

let isWorkerStarting = false;

function ensureWorkerIsStarting(): void {
  if (worker || hasFailed || isWorkerStarting) return;
  isWorkerStarting = true;
  void startWorker()
    .catch(stopAfterFailure)
    .finally(() => {
      isWorkerStarting = false;
    });
}

export function prepareBrowserCardTextReading(): void {
  if (browserReadsCardText()) ensureWorkerIsStarting();
}

function readWithWorker(
  readyWorker: Worker,
  imageData: ImageData,
  gameKey: string,
): Promise<OcrRegionReadouts | null> {
  const readId = nextReadId++;
  const pixels = imageData.data.buffer as ArrayBuffer;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new BrowserOcrReadTimeoutError("Text reading in the browser took too long.")),
      BROWSER_OCR_READ_TIMEOUT_MS,
    );
    pendingReads.set(readId, {
      resolve: (readouts) => {
        clearTimeout(timeout);
        resolve(readouts);
      },
      reject: (error) => {
        clearTimeout(timeout);
        reject(error);
      },
    });
    const request: BrowserOcrWorkerRequest = {
      type: "read",
      readId,
      gameKey,
      pixels,
      width: imageData.width,
      height: imageData.height,
    };
    readyWorker.postMessage(request, [pixels]);
  });
}

export async function readBrowserCardText(
  canvas: HTMLCanvasElement,
  gameKey: string | undefined,
): Promise<OcrRegionReadouts | null> {
  if (!browserReadsCardText() || !gameKey || !OCR_REGIONS_BY_GAME_KEY[gameKey]?.length) {
    return null;
  }
  if (!worker || !isWorkerReady) {
    ensureWorkerIsStarting();
    return null;
  }
  const imageData = canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height);
  if (!imageData?.width || !imageData.height) return null;
  try {
    const readouts = await readWithWorker(worker, imageData, gameKey);
    readRecovery.recordSuccess();
    return readouts;
  } catch (error) {
    if (error instanceof BrowserOcrReadTimeoutError) pauseAfterTimeout(error);
    else stopAfterFailure(error);
    return null;
  }
}
