import { INFERENCE_WASM_MAX_THREADS } from "@/lib/constants/scanner";
import type {
  BrowserOcrWorkerInitRequest,
  BrowserOcrWorkerReadRequest,
  BrowserOcrWorkerRequest,
  BrowserOcrWorkerScope,
  OnnxRuntimeModule,
  OnnxRuntimeWasmPaths,
} from "@/lib/interfaces/scanner";
import {
  OCR_REGIONS_BY_GAME_KEY,
  OCR_RGB_CHANNELS,
  cropOcrPixels,
  emptyOcrTimings,
  parseOcrDictionary,
  readOcrRegionsFromPixels,
  rgbaToOcrRgbPixels,
  type OcrEngine,
} from "@magic-vault/shared";
import type { InferenceSession } from "onnxruntime-web/wasm";
import { resizeOcrPixels, rotateOcrPixelsCounterClockwise } from "./ocr-pixel-ops";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

async function runSession(
  ort: OnnxRuntimeModule,
  session: InferenceSession,
  input: Float32Array,
  width: number,
  height: number,
): Promise<{ data: Float32Array; dims: readonly number[] }> {
  const tensor = new ort.Tensor("float32", input, [1, OCR_RGB_CHANNELS, height, width]);
  let results: InferenceSession.ReturnType | undefined;
  try {
    results = await session.run({ [session.inputNames[0]]: tensor });
    const output = results[session.outputNames[0]];
    return {
      data: Float32Array.from(output.data as ArrayLike<number>),
      dims: [...output.dims],
    };
  } finally {
    tensor.dispose();
    for (const result of Object.values(results ?? {})) result.dispose();
  }
}

async function createEngine(
  ort: OnnxRuntimeModule,
  request: BrowserOcrWorkerInitRequest,
): Promise<OcrEngine> {
  const sessionOptions = { executionProviders: ["wasm"] };
  const [detection, recognition] = await Promise.all([
    ort.InferenceSession.create(request.detectionModel, sessionOptions),
    ort.InferenceSession.create(request.recognitionModel, sessionOptions),
  ]);
  return {
    dictionary: parseOcrDictionary(new TextDecoder().decode(request.dictionary)),
    async detect(input, width, height) {
      return (await runSession(ort, detection, input, width, height)).data;
    },
    async recognize(input, width, height) {
      const { data, dims } = await runSession(ort, recognition, input, width, height);
      return { scores: data, steps: dims[1], classes: dims[2] };
    },
    async resize(image, width, height) {
      return resizeOcrPixels(image, width, height).data;
    },
    async extractAndResize(image, rectangle, width, height) {
      return resizeOcrPixels(cropOcrPixels(image, rectangle), width, height).data;
    },
    async extractAndRotate(image, rectangle, rotationDegrees) {
      return rotateOcrPixelsCounterClockwise(cropOcrPixels(image, rectangle), rotationDegrees);
    },
  };
}

function readCardText(engine: OcrEngine, request: BrowserOcrWorkerReadRequest) {
  const regions = OCR_REGIONS_BY_GAME_KEY[request.gameKey] ?? [];
  if (regions.length === 0) return Promise.resolve(null);
  const image = rgbaToOcrRgbPixels({
    data: new Uint8ClampedArray(request.pixels),
    width: request.width,
    height: request.height,
  });
  return readOcrRegionsFromPixels(engine, image, regions, emptyOcrTimings());
}

export function serveBrowserOcrWorker(
  ort: OnnxRuntimeModule,
  wasmPaths: OnnxRuntimeWasmPaths,
): void {
  ort.env.wasm.wasmPaths = wasmPaths;
  ort.env.wasm.numThreads = globalThis.crossOriginIsolated
    ? Math.min(INFERENCE_WASM_MAX_THREADS, navigator.hardwareConcurrency || 1)
    : 1;
  ort.env.wasm.proxy = false;

  const scope = globalThis as unknown as BrowserOcrWorkerScope;
  let engine: Promise<OcrEngine> | null = null;
  let readQueue: Promise<unknown> = Promise.resolve();

  scope.onmessage = (event) => {
    const request: BrowserOcrWorkerRequest = event.data;
    if (request.type === "init") {
      engine = createEngine(ort, request);
      void engine.then(
        () => scope.postMessage({ type: "ready" }),
        (error: unknown) =>
          scope.postMessage({
            type: "init-error",
            message: errorMessage(error, "Text reading failed to start."),
          }),
      );
      return;
    }
    const { readId } = request;
    const read = readQueue.then(async () => {
      if (!engine) throw new Error("Text reading is not ready.");
      return readCardText(await engine, request);
    });
    readQueue = read.catch(() => undefined);
    void read.then(
      (readouts) => scope.postMessage({ type: "result", readId, readouts }),
      (error: unknown) =>
        scope.postMessage({
          type: "read-error",
          readId,
          message: errorMessage(error, "Text reading failed."),
        }),
    );
  };
}
