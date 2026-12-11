import type {
  DesktopCardTextRequest,
  DesktopVisionModelRequest,
  PinnedModel,
} from "@magic-vault/shared";
import { app, ipcMain, utilityProcess, type UtilityProcess } from "electron";
import path from "path";
import { isAppOrigin } from "./app-url";
import {
  VISION_ALLOWED_MODELS,
  VISION_CHANNELS,
  VISION_MAX_GAME_KEY_LENGTH,
  VISION_MAX_IMAGE_SIDE_PX,
  VISION_MAX_TEXT_IMAGE_BYTES,
  VISION_MODEL_CACHE_DIRECTORY,
  VISION_MODEL_CACHE_ENV,
  VISION_WORKER_FILE,
} from "./constants/vision";
import type {
  PendingVisionRequest,
  VisionWorkerReply,
  VisionWorkerRequest,
  VisionWorkerRequestBody,
} from "./interfaces/vision";

let worker: UtilityProcess | null = null;
let nextRequestId = 1;
const pendingRequests = new Map<number, PendingVisionRequest>();

function failPendingRequests(message: string) {
  for (const pending of pendingRequests.values()) pending.reject(new Error(message));
  pendingRequests.clear();
}

function startWorker(): UtilityProcess {
  const child = utilityProcess.fork(path.join(__dirname, VISION_WORKER_FILE), [], {
    serviceName: "Mault card recognition",
    env: {
      ...process.env,
      [VISION_MODEL_CACHE_ENV]: path.join(app.getPath("userData"), VISION_MODEL_CACHE_DIRECTORY),
    },
  });
  child.on("message", (reply: VisionWorkerReply) => {
    const pending = pendingRequests.get(reply.id);
    if (!pending) return;
    pendingRequests.delete(reply.id);
    if (reply.ok) pending.resolve(reply.result);
    else pending.reject(new Error(reply.message));
  });
  child.once("exit", () => {
    if (worker === child) worker = null;
    failPendingRequests("Card recognition stopped unexpectedly.");
  });
  return child;
}

function requestWorker(body: VisionWorkerRequestBody): Promise<unknown> {
  worker ??= startWorker();
  const id = nextRequestId++;
  const request = { ...body, id } as VisionWorkerRequest;
  return new Promise((resolve, reject) => {
    pendingRequests.set(id, { resolve, reject });
    worker!.postMessage(request);
  });
}

function toBytes(value: unknown): Uint8Array | null {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return null;
}

function isImageSide(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0 && (value as number) <= VISION_MAX_IMAGE_SIDE_PX;
}

function allowedModel(value: unknown): PinnedModel | null {
  const sha256 = (value as Partial<PinnedModel> | null)?.sha256;
  return VISION_ALLOWED_MODELS.find((model) => model.sha256 === sha256) ?? null;
}

function parseRunModelRequest(value: unknown): VisionWorkerRequestBody | null {
  const request = value as Partial<DesktopVisionModelRequest> | null;
  const model = allowedModel(request?.model);
  const pixels = toBytes(request?.pixels);
  if (!model || !pixels || !isImageSide(request?.width) || !isImageSide(request?.height)) {
    return null;
  }
  if (pixels.byteLength !== request.width * request.height * 4) return null;
  return { type: "run-model", model, pixels, width: request.width, height: request.height };
}

function parseReadTextRequest(value: unknown): VisionWorkerRequestBody | null {
  const request = value as Partial<DesktopCardTextRequest> | null;
  const image = toBytes(request?.image);
  const gameKey = request?.gameKey;
  if (
    !image ||
    image.byteLength === 0 ||
    image.byteLength > VISION_MAX_TEXT_IMAGE_BYTES ||
    typeof gameKey !== "string" ||
    gameKey.length === 0 ||
    gameKey.length > VISION_MAX_GAME_KEY_LENGTH
  ) {
    return null;
  }
  return { type: "read-text", gameKey, image };
}

export function registerVisionIpc() {
  ipcMain.handle(VISION_CHANNELS.runModel, (event, value: unknown) => {
    if (!isAppOrigin(event.senderFrame?.origin)) throw new Error("Not allowed.");
    const request = parseRunModelRequest(value);
    if (!request) throw new Error("Unsupported card recognition request.");
    return requestWorker(request);
  });
  ipcMain.handle(VISION_CHANNELS.readText, (event, value: unknown) => {
    if (!isAppOrigin(event.senderFrame?.origin)) throw new Error("Not allowed.");
    const request = parseReadTextRequest(value);
    if (!request) throw new Error("Unsupported text reading request.");
    return requestWorker(request);
  });
  app.on("will-quit", () => {
    worker?.kill();
    worker = null;
  });
}
