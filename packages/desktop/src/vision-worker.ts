import { IMAGENET_MEAN, IMAGENET_STD, OCR_REGIONS_BY_GAME_KEY, rgbaToChw } from "@magic-vault/shared";
import type { PinnedModel } from "@magic-vault/shared";
import { InferenceSession, Tensor } from "../../server/src/lib/onnx-runtime";
import { resolvePinnedModelPath } from "../../server/src/lib/models/model-registry";
import { ocrRegions } from "../../server/src/lib/ocr";
import { setPaddleOcrSessionOptions } from "../../server/src/lib/paddle-ocr";
import { VISION_SESSION_OPTIONS } from "./lib/constants/vision";
import type {
  VisionWorkerReply,
  VisionWorkerRequest,
  VisionWorkerRunModelRequest,
  VisionWorkerReadTextRequest,
} from "./lib/interfaces/vision";

setPaddleOcrSessionOptions(VISION_SESSION_OPTIONS);

const sessions = new Map<string, Promise<InferenceSession>>();

function sessionFor(model: PinnedModel): Promise<InferenceSession> {
  let session = sessions.get(model.sha256);
  if (!session) {
    session = resolvePinnedModelPath(model).then((modelPath) =>
      InferenceSession.create(modelPath, VISION_SESSION_OPTIONS),
    );
    sessions.set(model.sha256, session);
    session.catch(() => {
      if (sessions.get(model.sha256) === session) sessions.delete(model.sha256);
    });
  }
  return session;
}

async function runModel({ model, pixels, width, height }: VisionWorkerRunModelRequest) {
  const session = await sessionFor(model);
  const tensorData = rgbaToChw({ width, height, data: pixels }, IMAGENET_MEAN, IMAGENET_STD);
  const input = new Tensor("float32", tensorData, [1, 3, height, width]);
  const results = await session.run({ [session.inputNames[0]]: input });
  const outputs: Record<string, Float32Array> = {};
  for (const [name, tensor] of Object.entries(results)) {
    outputs[name] = Float32Array.from(tensor.data as ArrayLike<number>);
  }
  return { outputs, outputNames: [...session.outputNames] };
}

function readText({ gameKey, image }: VisionWorkerReadTextRequest) {
  const regions = OCR_REGIONS_BY_GAME_KEY[gameKey] ?? [];
  if (regions.length === 0) return Promise.resolve(null);
  return ocrRegions(Buffer.from(image), regions);
}

function handle(request: VisionWorkerRequest): Promise<unknown> {
  return request.type === "run-model" ? runModel(request) : readText(request);
}

process.parentPort.on("message", ({ data }) => {
  const request = data as VisionWorkerRequest;
  void handle(request).then(
    (result) => {
      const reply: VisionWorkerReply = { id: request.id, ok: true, result };
      process.parentPort.postMessage(reply);
    },
    (error: unknown) => {
      const reply: VisionWorkerReply = {
        id: request.id,
        ok: false,
        message: error instanceof Error ? error.message : String(error),
      };
      process.parentPort.postMessage(reply);
    },
  );
});
