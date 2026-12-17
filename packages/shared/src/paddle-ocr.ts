import {
  PADDLE_OCR_BOX_THRESHOLD,
  PADDLE_OCR_DETECTION_MAX_SIDE,
  PADDLE_OCR_DETECTION_MEAN,
  PADDLE_OCR_DETECTION_STD,
  PADDLE_OCR_DETECTION_STRIDE,
  PADDLE_OCR_MIN_BOX_SIDE_PX,
  PADDLE_OCR_PIXEL_THRESHOLD,
  PADDLE_OCR_RECOGNITION_HEIGHT,
  PADDLE_OCR_RECOGNITION_MAX_WIDTH,
  PADDLE_OCR_RECOGNITION_MEAN,
  PADDLE_OCR_RECOGNITION_MIN_WIDTH,
  PADDLE_OCR_RECOGNITION_STD,
  PADDLE_OCR_UNCLIP_RATIO,
  OCR_PIXEL_VALUES,
  OCR_RGB_CHANNELS,
} from "./constants/ocr-pipeline.constant";
import type {
  OcrBox,
  OcrEngine,
  OcrRecognitionScores,
  OcrRecognizedText,
  OcrRectangle,
  OcrRgbPixels,
  OcrTextBox,
  OcrTimings,
} from "./interfaces/ocr-pipeline.interface";

function normalizationTable(mean: number[], std: number[]): Float32Array {
  const table = new Float32Array(OCR_RGB_CHANNELS * OCR_PIXEL_VALUES);
  for (let channel = 0; channel < OCR_RGB_CHANNELS; channel++) {
    for (let value = 0; value < OCR_PIXEL_VALUES; value++) {
      table[channel * OCR_PIXEL_VALUES + value] =
        (value / 255 - mean[channel]) / std[channel];
    }
  }
  return table;
}

const detectionNormalization = normalizationTable(
  PADDLE_OCR_DETECTION_MEAN,
  PADDLE_OCR_DETECTION_STD,
);
const recognitionNormalization = normalizationTable(
  PADDLE_OCR_RECOGNITION_MEAN,
  PADDLE_OCR_RECOGNITION_STD,
);

export function emptyOcrTimings(): OcrTimings {
  return {
    detectionPasses: 0,
    detectionMs: 0,
    recognizedBoxes: 0,
    recognitionMs: 0,
  };
}

export function rgbaToOcrRgbPixels(rgba: {
  data: Uint8Array | Uint8ClampedArray;
  width: number;
  height: number;
}): OcrRgbPixels {
  const pixelCount = rgba.width * rgba.height;
  const data = new Uint8Array(pixelCount * OCR_RGB_CHANNELS);
  for (let pixel = 0; pixel < pixelCount; pixel++) {
    data[pixel * 3] = rgba.data[pixel * 4];
    data[pixel * 3 + 1] = rgba.data[pixel * 4 + 1];
    data[pixel * 3 + 2] = rgba.data[pixel * 4 + 2];
  }
  return { data, width: rgba.width, height: rgba.height };
}

export function cropOcrPixels(image: OcrRgbPixels, window: OcrRectangle): OcrRgbPixels {
  const { left, top, width, height } = window;
  if (
    left < 0 ||
    top < 0 ||
    width <= 0 ||
    height <= 0 ||
    left + width > image.width ||
    top + height > image.height
  ) {
    throw new Error("The OCR window is outside the image.");
  }
  if (width === image.width && height === image.height) return image;
  const rowBytes = width * OCR_RGB_CHANNELS;
  const data = new Uint8Array(rowBytes * height);
  for (let row = 0; row < height; row++) {
    const start = ((top + row) * image.width + left) * OCR_RGB_CHANNELS;
    data.set(image.data.subarray(start, start + rowBytes), row * rowBytes);
  }
  return { data, width, height };
}

function strideSize(size: number, scale: number): number {
  return Math.max(
    PADDLE_OCR_DETECTION_STRIDE,
    Math.round((size * scale) / PADDLE_OCR_DETECTION_STRIDE) *
      PADDLE_OCR_DETECTION_STRIDE,
  );
}

function toBgrTensorData(pixels: OcrRgbPixels, table: Float32Array): Float32Array {
  const plane = pixels.width * pixels.height;
  const { data } = pixels;
  const input = new Float32Array(OCR_RGB_CHANNELS * plane);
  for (let pixel = 0, source = 0; pixel < plane; pixel++, source += OCR_RGB_CHANNELS) {
    input[pixel] = table[data[source + 2]];
    input[plane + pixel] = table[OCR_PIXEL_VALUES + data[source + 1]];
    input[2 * plane + pixel] = table[2 * OCR_PIXEL_VALUES + data[source]];
  }
  return input;
}

function boxesFromProbabilityMap(
  probability: Float32Array,
  width: number,
  height: number,
): OcrBox[] {
  const visited = new Uint8Array(width * height);
  const boxes: OcrBox[] = [];
  const stack: number[] = [];
  const isText = (pixel: number) =>
    !visited[pixel] && probability[pixel] > PADDLE_OCR_PIXEL_THRESHOLD;
  for (let start = 0; start < probability.length; start++) {
    if (!isText(start)) continue;
    visited[start] = 1;
    stack.push(start);
    let x0 = width;
    let y0 = height;
    let x1 = 0;
    let y1 = 0;
    let scoreSum = 0;
    let pixelCount = 0;
    while (stack.length > 0) {
      const pixel = stack.pop()!;
      const x = pixel % width;
      const y = (pixel - x) / width;
      scoreSum += probability[pixel];
      pixelCount++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x > 0 && isText(pixel - 1)) {
        visited[pixel - 1] = 1;
        stack.push(pixel - 1);
      }
      if (x < width - 1 && isText(pixel + 1)) {
        visited[pixel + 1] = 1;
        stack.push(pixel + 1);
      }
      if (y > 0 && isText(pixel - width)) {
        visited[pixel - width] = 1;
        stack.push(pixel - width);
      }
      if (y < height - 1 && isText(pixel + width)) {
        visited[pixel + width] = 1;
        stack.push(pixel + width);
      }
    }
    const boxWidth = x1 - x0 + 1;
    const boxHeight = y1 - y0 + 1;
    if (
      Math.min(boxWidth, boxHeight) < PADDLE_OCR_MIN_BOX_SIDE_PX ||
      scoreSum / pixelCount < PADDLE_OCR_BOX_THRESHOLD
    ) {
      continue;
    }
    const unclip =
      (boxWidth * boxHeight * PADDLE_OCR_UNCLIP_RATIO) /
      (2 * (boxWidth + boxHeight));
    boxes.push({
      x0: Math.max(0, (x0 - unclip) / width),
      y0: Math.max(0, (y0 - unclip) / height),
      x1: Math.min(1, (x1 + 1 + unclip) / width),
      y1: Math.min(1, (y1 + 1 + unclip) / height),
    });
  }
  return boxes;
}

async function detectBoxes(engine: OcrEngine, pixels: OcrRgbPixels): Promise<OcrBox[]> {
  const scale = Math.min(
    1,
    PADDLE_OCR_DETECTION_MAX_SIDE / Math.max(pixels.width, pixels.height),
  );
  const width = strideSize(pixels.width, scale);
  const height = strideSize(pixels.height, scale);
  const resized = await engine.resize(pixels, width, height);
  const probability = await engine.detect(
    toBgrTensorData({ data: resized, width, height }, detectionNormalization),
    width,
    height,
  );
  return boxesFromProbabilityMap(probability, width, height);
}

export function decodeOcrCtc(
  { scores, steps, classes }: OcrRecognitionScores,
  dictionary: string[],
): OcrRecognizedText {
  let text = "";
  let previous = -1;
  let confidenceSum = 0;
  let characters = 0;
  for (let step = 0; step < steps; step++) {
    const stepOffset = step * classes;
    let best = 0;
    let bestScore = -Infinity;
    for (let index = 0; index < classes; index++) {
      const score = scores[stepOffset + index];
      if (score > bestScore) {
        bestScore = score;
        best = index;
      }
    }
    if (best !== 0 && best !== previous) {
      text += best <= dictionary.length ? dictionary[best - 1] : " ";
      confidenceSum += bestScore;
      characters++;
    }
    previous = best;
  }
  return {
    text: text.trim(),
    confidence: characters > 0 ? confidenceSum / characters : 0,
  };
}

async function recognitionCrop(
  engine: OcrEngine,
  pixels: OcrRgbPixels,
  box: OcrBox,
): Promise<OcrRgbPixels | null> {
  const left = Math.floor(box.x0 * pixels.width);
  const top = Math.floor(box.y0 * pixels.height);
  const width = Math.min(pixels.width - left, Math.ceil(box.x1 * pixels.width) - left);
  const height = Math.min(
    pixels.height - top,
    Math.ceil(box.y1 * pixels.height) - top,
  );
  if (width <= 0 || height <= 0) return null;
  const targetWidth = Math.min(
    PADDLE_OCR_RECOGNITION_MAX_WIDTH,
    Math.max(
      PADDLE_OCR_RECOGNITION_MIN_WIDTH,
      Math.ceil((PADDLE_OCR_RECOGNITION_HEIGHT * width) / height),
    ),
  );
  const data = await engine.extractAndResize(
    pixels,
    { left, top, width, height },
    targetWidth,
    PADDLE_OCR_RECOGNITION_HEIGHT,
  );
  return { data, width: targetWidth, height: PADDLE_OCR_RECOGNITION_HEIGHT };
}

async function recognizeCrop(
  engine: OcrEngine,
  crop: OcrRgbPixels,
): Promise<OcrRecognizedText> {
  return decodeOcrCtc(
    await engine.recognize(
      toBgrTensorData(crop, recognitionNormalization),
      crop.width,
      crop.height,
    ),
    engine.dictionary,
  );
}

function toImageBox(
  box: OcrBox,
  window: OcrRectangle,
  imageWidth: number,
  imageHeight: number,
): OcrBox {
  return {
    x0: (window.left + box.x0 * window.width) / imageWidth,
    y0: (window.top + box.y0 * window.height) / imageHeight,
    x1: (window.left + box.x1 * window.width) / imageWidth,
    y1: (window.top + box.y1 * window.height) / imageHeight,
  };
}

export async function readOcrTextBoxes(
  engine: OcrEngine,
  image: OcrRgbPixels,
  timings: OcrTimings,
  window?: OcrRectangle,
  keepsImageBox?: (box: OcrBox) => boolean,
): Promise<OcrTextBox[]> {
  if (image.width === 0 || image.height === 0) return [];
  const area = window ?? { left: 0, top: 0, width: image.width, height: image.height };
  const pixels = cropOcrPixels(image, area);

  const detectionStart = performance.now();
  const imageBoxes = (await detectBoxes(engine, pixels))
    .map((box) => ({ box, imageBox: toImageBox(box, area, image.width, image.height) }))
    .filter(({ imageBox }) => !keepsImageBox || keepsImageBox(imageBox));
  timings.detectionPasses++;
  timings.detectionMs += performance.now() - detectionStart;

  const recognitionStart = performance.now();
  const cropped = await Promise.all(
    imageBoxes.map(async ({ box, imageBox }) => ({
      imageBox,
      crop: await recognitionCrop(engine, pixels, box),
    })),
  );
  const readable = cropped.filter(
    (entry): entry is { imageBox: OcrBox; crop: OcrRgbPixels } => !!entry.crop,
  );
  const recognized: OcrRecognizedText[] = [];
  for (const { crop } of readable) {
    recognized.push(await recognizeCrop(engine, crop));
  }
  timings.recognizedBoxes += readable.length;
  timings.recognitionMs += performance.now() - recognitionStart;

  return readable.flatMap(({ imageBox }, index) =>
    recognized[index].text
      ? [{ box: imageBox, ...recognized[index] }]
      : [],
  );
}

export async function recognizeOcrRectangle(
  engine: OcrEngine,
  image: OcrRgbPixels,
  rectangle: OcrRectangle,
  timings: OcrTimings,
): Promise<OcrTextBox | null> {
  if (image.width === 0 || image.height === 0) return null;
  const recognitionStart = performance.now();
  const crop = await recognitionCrop(engine, cropOcrPixels(image, rectangle), {
    x0: 0,
    y0: 0,
    x1: 1,
    y1: 1,
  });
  const recognized = crop ? await recognizeCrop(engine, crop) : null;
  timings.recognizedBoxes++;
  timings.recognitionMs += performance.now() - recognitionStart;
  if (!recognized?.text) return null;
  return {
    box: toImageBox({ x0: 0, y0: 0, x1: 1, y1: 1 }, rectangle, image.width, image.height),
    ...recognized,
  };
}

export function parseOcrDictionary(text: string): string[] {
  return text.replace(/\r?\n$/, "").split(/\r?\n/);
}
