import { readFile } from "node:fs/promises";
import {
  OCR_RGB_CHANNELS,
  OCR_ROTATION_BACKGROUND,
  parseOcrDictionary,
  type OcrEngine,
  type OcrRectangle,
  type OcrRgbPixels,
} from "@magic-vault/shared";
import { InferenceSession, Tensor } from "./onnx-runtime";
import sharp from "sharp";
import { sharpImage } from "./sharp-image";
import { resolvePaddleOcrModelPaths } from "./models/model-registry";
import { hostOnnxSessionOptions } from "./onnx-session-options";

let enginePromise: Promise<OcrEngine> | null = null;
let sessionOptions: InferenceSession.SessionOptions | null = null;

export function setPaddleOcrSessionOptions(options: InferenceSession.SessionOptions): void {
  sessionOptions = options;
}

export async function decodeOcrImage(buffer: Buffer): Promise<OcrRgbPixels> {
  const { data, info } = await sharpImage(buffer)
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels !== OCR_RGB_CHANNELS) {
    throw new Error(
      `Expected a ${OCR_RGB_CHANNELS}-channel image, got ${info.channels} channel(s)`,
    );
  }
  return { data, width: info.width, height: info.height };
}

export function rawOcrImage(image: OcrRgbPixels): sharp.Sharp {
  return sharp(image.data, {
    raw: { width: image.width, height: image.height, channels: OCR_RGB_CHANNELS },
  });
}

async function runSession(
  session: InferenceSession,
  input: Float32Array,
  width: number,
  height: number,
): Promise<Tensor> {
  const outputs = await session.run({
    [session.inputNames[0]]: new Tensor("float32", input, [1, OCR_RGB_CHANNELS, height, width]),
  });
  return outputs[session.outputNames[0]];
}

function sharpOcrEngine(
  detection: InferenceSession,
  recognition: InferenceSession,
  dictionary: string[],
): OcrEngine {
  return {
    dictionary,
    async detect(input, width, height) {
      return (await runSession(detection, input, width, height)).data as Float32Array;
    },
    async recognize(input, width, height) {
      const output = await runSession(recognition, input, width, height);
      const [, steps, classes] = output.dims;
      return { scores: output.data as Float32Array, steps, classes };
    },
    resize(image, width, height) {
      return rawOcrImage(image).resize(width, height, { fit: "fill" }).raw().toBuffer();
    },
    extractAndResize(image, rectangle: OcrRectangle, width, height) {
      return rawOcrImage(image)
        .extract(rectangle)
        .resize(width, height, { fit: "fill" })
        .raw()
        .toBuffer();
    },
    async extractAndRotate(image, rectangle: OcrRectangle, rotationDegrees) {
      const { data, info } = await rawOcrImage(image)
        .extract(rectangle)
        .rotate(-rotationDegrees, { background: OCR_ROTATION_BACKGROUND })
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { data, width: info.width, height: info.height };
    },
  };
}

export function getPaddleOcrEngine(): Promise<OcrEngine> {
  if (!enginePromise) {
    enginePromise = (async () => {
      const paths = await resolvePaddleOcrModelPaths();
      const options = sessionOptions ?? hostOnnxSessionOptions();
      const [detection, recognition, dictionary] = await Promise.all([
        InferenceSession.create(paths.detection, options),
        InferenceSession.create(paths.recognition, options),
        readFile(paths.dictionary, "utf8"),
      ]);
      console.log("[paddle-ocr] Detection and recognition models loaded");
      return sharpOcrEngine(detection, recognition, parseOcrDictionary(dictionary));
    })();
    enginePromise.catch(() => {
      enginePromise = null;
    });
  }
  return enginePromise;
}
