import { InferenceSession, Tensor } from "./onnx-runtime";
import { sharpImage } from "./sharp-image";
import { IMAGENET_MEAN, IMAGENET_STD, MILO_INPUT_SIZE } from "@magic-vault/shared";
import { resolveMiloModelPath } from "./models/model-registry";
import { hostOnnxSessionOptions } from "./onnx-session-options";

let sessionPromise: Promise<InferenceSession> | null = null;

async function getSession(): Promise<InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const modelPath = await resolveMiloModelPath();
      console.log("[milo] Loading Milo embedder model...");
      const session = await InferenceSession.create(modelPath, hostOnnxSessionOptions());
      console.log("[milo] Milo model loaded (128 dimensions)");
      return session;
    })();
    sessionPromise.catch(() => {
      sessionPromise = null;
    });
  }
  return sessionPromise;
}

async function toChwTensor(buffer: Buffer): Promise<Float32Array> {
  const { data, info } = await sharpImage(buffer)
    .rotate()
    .toColourspace("srgb")
    .resize(MILO_INPUT_SIZE, MILO_INPUT_SIZE, { fit: "fill", kernel: "linear" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.channels !== 3) {
    throw new Error(
      `Expected a 3-channel RGB image, got ${info.channels} channel(s)`,
    );
  }

  const plane = MILO_INPUT_SIZE * MILO_INPUT_SIZE;
  const chw = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    const o = i * 3;
    chw[i] = (data[o] / 255 - IMAGENET_MEAN[0]) / IMAGENET_STD[0];
    chw[plane + i] = (data[o + 1] / 255 - IMAGENET_MEAN[1]) / IMAGENET_STD[1];
    chw[2 * plane + i] = (data[o + 2] / 255 - IMAGENET_MEAN[2]) / IMAGENET_STD[2];
  }
  return chw;
}

export async function embedCardImage(buffer: Buffer): Promise<number[]> {
  const session = await getSession();
  const chw = await toChwTensor(buffer);
  const tensor = new Tensor("float32", chw, [1, 3, MILO_INPUT_SIZE, MILO_INPUT_SIZE]);
  const inputName = session.inputNames[0];
  const outputName = session.outputNames[0];
  const outputs = await session.run({ [inputName]: tensor });
  const raw = outputs[outputName].data as Float32Array;

  let normSq = 0;
  for (let i = 0; i < raw.length; i++) normSq += raw[i] * raw[i];
  const norm = Math.sqrt(normSq);
  const denom = norm > 1e-8 ? norm : 1;

  const embedding = new Array<number>(raw.length);
  for (let i = 0; i < raw.length; i++) embedding[i] = raw[i] / denom;
  return embedding;
}
