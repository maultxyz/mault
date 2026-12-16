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

let isEnabled = false;
let hasFailed = false;
let worker: Worker | null = null;
let isWorkerReady = false;
let nextReadId = 1;
const pendingReads = new Map<number, PendingBrowserOcrRead>();

export function setBrowserCardTextReading(enabled: boolean): void {
  isEnabled = enabled;
}

export function browserReadsCardText(): boolean {
  return isEnabled && !hasFailed && !getOnnxRuntimeFailure() && typeof Worker !== "undefined";
}

function stopAfterFailure(error: unknown): void {
  if (hasFailed) return;
  console.warn("[browser-ocr] text reading in the browser failed, the server reads the text:", error);
  hasFailed = true;
  isWorkerReady = false;
  worker?.terminate();
  worker = null;
  const failure = error instanceof Error ? error : new Error(String(error));
  for (const pending of pendingReads.values()) pending.reject(failure);
  pendingReads.clear();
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

function ensureWorkerIsStarting(): void {
  if (worker || hasFailed) return;
  void startWorker().catch(stopAfterFailure);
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
      () => reject(new Error("Text reading in the browser took too long.")),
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
    return await readWithWorker(worker, imageData, gameKey);
  } catch (error) {
    stopAfterFailure(error);
    return null;
  }
}
