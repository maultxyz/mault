import { CORNER_DETECTOR_MODEL, MILO_MODEL, type PinnedModel } from "@magic-vault/shared";
import type { InferenceSession } from "onnxruntime-node";

export const VISION_CHANNELS = {
  runModel: "vision:run-model",
  readText: "vision:read-text",
} as const;

export const VISION_WORKER_FILE = "vision-worker.js";
export const VISION_MODEL_CACHE_DIRECTORY = "vision-models";
export const VISION_MODEL_CACHE_ENV = "COLLECTORVISION_CACHE";

export const VISION_ALLOWED_MODELS: readonly PinnedModel[] = [CORNER_DETECTOR_MODEL, MILO_MODEL];

export const VISION_SESSION_OPTIONS: InferenceSession.SessionOptions = {
  executionProviders: ["cpu"],
  intraOpNumThreads: 4,
  extra: { session: { intra_op: { allow_spinning: "0" } } },
};

export const VISION_MAX_IMAGE_SIDE_PX = 4096;
export const VISION_MAX_TEXT_IMAGE_BYTES = 16 * 1024 * 1024;
export const VISION_MAX_GAME_KEY_LENGTH = 64;
