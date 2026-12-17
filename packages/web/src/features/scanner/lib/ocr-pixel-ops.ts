import { BROWSER_OCR_LANCZOS_LOBES } from "@/lib/constants/scanner";
import {
  OCR_RGB_CHANNELS,
  OCR_ROTATION_BACKGROUND,
  type OcrRgbPixels,
} from "@magic-vault/shared";

function lanczos(x: number): number {
  if (x === 0) return 1;
  if (Math.abs(x) >= BROWSER_OCR_LANCZOS_LOBES) return 0;
  const angle = Math.PI * x;
  return (
    (BROWSER_OCR_LANCZOS_LOBES * Math.sin(angle) * Math.sin(angle / BROWSER_OCR_LANCZOS_LOBES)) /
    (angle * angle)
  );
}

function resampleTaps(sourceSize: number, targetSize: number) {
  const scale = sourceSize / targetSize;
  const support = Math.max(1, scale);
  const radius = BROWSER_OCR_LANCZOS_LOBES * support;
  return Array.from({ length: targetSize }, (_, target) => {
    const center = (target + 0.5) * scale;
    const first = Math.max(0, Math.floor(center - radius));
    const last = Math.min(sourceSize - 1, Math.ceil(center + radius));
    const weights: number[] = [];
    let total = 0;
    for (let source = first; source <= last; source++) {
      const weight = lanczos((source + 0.5 - center) / support);
      weights.push(weight);
      total += weight;
    }
    return { first, weights: weights.map((weight) => weight / (total || 1)) };
  });
}

function toByte(value: number): number {
  return value <= 0 ? 0 : value >= 255 ? 255 : Math.round(value);
}

export function resizeOcrPixels(
  image: OcrRgbPixels,
  width: number,
  height: number,
): OcrRgbPixels {
  if (image.width === width && image.height === height) return image;
  const columnTaps = resampleTaps(image.width, width);
  const rowTaps = resampleTaps(image.height, height);
  const horizontal = new Float32Array(width * image.height * OCR_RGB_CHANNELS);
  for (let row = 0; row < image.height; row++) {
    const sourceRow = row * image.width;
    for (let column = 0; column < width; column++) {
      const { first, weights } = columnTaps[column];
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let tap = 0; tap < weights.length; tap++) {
        const source = (sourceRow + first + tap) * OCR_RGB_CHANNELS;
        red += image.data[source] * weights[tap];
        green += image.data[source + 1] * weights[tap];
        blue += image.data[source + 2] * weights[tap];
      }
      const target = (row * width + column) * OCR_RGB_CHANNELS;
      horizontal[target] = red;
      horizontal[target + 1] = green;
      horizontal[target + 2] = blue;
    }
  }
  const data = new Uint8Array(width * height * OCR_RGB_CHANNELS);
  for (let row = 0; row < height; row++) {
    const { first, weights } = rowTaps[row];
    for (let column = 0; column < width; column++) {
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let tap = 0; tap < weights.length; tap++) {
        const source = ((first + tap) * width + column) * OCR_RGB_CHANNELS;
        red += horizontal[source] * weights[tap];
        green += horizontal[source + 1] * weights[tap];
        blue += horizontal[source + 2] * weights[tap];
      }
      const target = (row * width + column) * OCR_RGB_CHANNELS;
      data[target] = toByte(red);
      data[target + 1] = toByte(green);
      data[target + 2] = toByte(blue);
    }
  }
  return { data, width, height };
}

function copyPixel(
  source: OcrRgbPixels,
  sourceX: number,
  sourceY: number,
  target: Uint8Array,
  targetIndex: number,
): void {
  const sourceIndex = (sourceY * source.width + sourceX) * OCR_RGB_CHANNELS;
  target[targetIndex] = source.data[sourceIndex];
  target[targetIndex + 1] = source.data[sourceIndex + 1];
  target[targetIndex + 2] = source.data[sourceIndex + 2];
}

function rotateQuarterTurns(image: OcrRgbPixels, clockwiseDegrees: 90 | 180 | 270): OcrRgbPixels {
  const { width, height } = image;
  const turnsSideways = clockwiseDegrees !== 180;
  const targetWidth = turnsSideways ? height : width;
  const targetHeight = turnsSideways ? width : height;
  const data = new Uint8Array(targetWidth * targetHeight * OCR_RGB_CHANNELS);
  for (let y = 0; y < targetHeight; y++) {
    for (let x = 0; x < targetWidth; x++) {
      const targetIndex = (y * targetWidth + x) * OCR_RGB_CHANNELS;
      if (clockwiseDegrees === 90) copyPixel(image, y, height - 1 - x, data, targetIndex);
      else if (clockwiseDegrees === 180) copyPixel(image, width - 1 - x, height - 1 - y, data, targetIndex);
      else copyPixel(image, width - 1 - y, x, data, targetIndex);
    }
  }
  return { data, width: targetWidth, height: targetHeight };
}

function sampleBilinear(image: OcrRgbPixels, x: number, y: number, channel: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fractionX = x - x0;
  const fractionY = y - y0;
  const background = [OCR_ROTATION_BACKGROUND.r, OCR_ROTATION_BACKGROUND.g, OCR_ROTATION_BACKGROUND.b][
    channel
  ];
  const at = (px: number, py: number) =>
    px < 0 || py < 0 || px >= image.width || py >= image.height
      ? background
      : image.data[(py * image.width + px) * OCR_RGB_CHANNELS + channel];
  const top = at(x0, y0) * (1 - fractionX) + at(x0 + 1, y0) * fractionX;
  const bottom = at(x0, y0 + 1) * (1 - fractionX) + at(x0 + 1, y0 + 1) * fractionX;
  return top * (1 - fractionY) + bottom * fractionY;
}

function rotateFreely(image: OcrRgbPixels, clockwiseDegrees: number): OcrRgbPixels {
  const radians = (clockwiseDegrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const width = Math.round(Math.abs(image.width * cos) + Math.abs(image.height * sin));
  const height = Math.round(Math.abs(image.width * sin) + Math.abs(image.height * cos));
  const sourceCenterX = image.width / 2;
  const sourceCenterY = image.height / 2;
  const data = new Uint8Array(width * height * OCR_RGB_CHANNELS);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offsetX = x + 0.5 - width / 2;
      const offsetY = y + 0.5 - height / 2;
      const sourceX = sourceCenterX + offsetX * cos + offsetY * sin - 0.5;
      const sourceY = sourceCenterY - offsetX * sin + offsetY * cos - 0.5;
      const targetIndex = (y * width + x) * OCR_RGB_CHANNELS;
      for (let channel = 0; channel < OCR_RGB_CHANNELS; channel++) {
        data[targetIndex + channel] = toByte(sampleBilinear(image, sourceX, sourceY, channel));
      }
    }
  }
  return { data, width, height };
}

export function rotateOcrPixelsCounterClockwise(
  image: OcrRgbPixels,
  rotationDegrees: number,
): OcrRgbPixels {
  const clockwiseDegrees = (((-rotationDegrees) % 360) + 360) % 360;
  if (clockwiseDegrees === 0) return image;
  if (clockwiseDegrees === 90 || clockwiseDegrees === 180 || clockwiseDegrees === 270) {
    return rotateQuarterTurns(image, clockwiseDegrees);
  }
  return rotateFreely(image, clockwiseDegrees);
}
