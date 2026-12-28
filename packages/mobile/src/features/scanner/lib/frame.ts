import { Images, type Image, type RawPixelData } from "react-native-nitro-image";
import type { CameraPhotoOutput } from "react-native-vision-camera";
import type { CardContour, CornerDetection, Point, RgbaImage } from "@magic-vault/shared";
import { bytesToBase64 } from "@/features/sorter/lib/bytes";
import { FILE_URI_SCHEME_PATTERN, WORKING_LONG_SIDE } from "@/lib/constants/scanner";
import type { CapturedFrame } from "@/lib/interfaces/scanner";

const CHANNEL_ORDERS: Record<string, [number, number, number] | undefined> = {
  RGBA: [0, 1, 2],
  RGBX: [0, 1, 2],
  BGRA: [2, 1, 0],
  BGRX: [2, 1, 0],
  ARGB: [1, 2, 3],
  XRGB: [1, 2, 3],
  ABGR: [3, 2, 1],
  XBGR: [3, 2, 1],
};

export function rawToRgba(raw: RawPixelData): RgbaImage {
  const { width, height, pixelFormat } = raw;
  const source = new Uint8Array(raw.buffer);
  const bytesPerPixel = pixelFormat === "RGB" || pixelFormat === "BGR" ? 3 : 4;
  const stride = Math.floor(source.length / height);
  const tight = stride === width * 4;

  if (tight && (pixelFormat === "RGBA" || pixelFormat === "RGBX")) {
    return { width, height, data: source, channelOrder: "rgba" };
  }
  if (tight && (pixelFormat === "BGRA" || pixelFormat === "BGRX")) {
    return { width, height, data: source, channelOrder: "bgra" };
  }

  const order =
    CHANNEL_ORDERS[pixelFormat] ?? (pixelFormat === "BGR" ? [2, 1, 0] : [0, 1, 2]);
  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    for (let x = 0; x < width; x++) {
      const s = row + x * bytesPerPixel;
      const d = (y * width + x) * 4;
      out[d] = source[s + order[0]];
      out[d + 1] = source[s + order[1]];
      out[d + 2] = source[s + order[2]];
      out[d + 3] = 255;
    }
  }
  return { width, height, data: out, channelOrder: "rgba" };
}

export async function imageToRgba(image: Image): Promise<RgbaImage> {
  return rawToRgba(await image.toRawPixelDataAsync(false));
}

async function cropToCoveredAspectRatio(image: Image, visibleAspectRatio: number): Promise<Image> {
  const imageAspectRatio = image.width / image.height;
  if (Math.abs(imageAspectRatio - visibleAspectRatio) < 0.01) return image;
  if (imageAspectRatio > visibleAspectRatio) {
    const croppedWidth = Math.round(image.height * visibleAspectRatio);
    const startX = Math.round((image.width - croppedWidth) / 2);
    return image.cropAsync(startX, 0, startX + croppedWidth, image.height);
  }
  const croppedHeight = Math.round(image.width / visibleAspectRatio);
  const startY = Math.round((image.height - croppedHeight) / 2);
  return image.cropAsync(0, startY, image.width, startY + croppedHeight);
}

export async function capturePhotoImage(
  output: CameraPhotoOutput,
  workingLongSide: number = WORKING_LONG_SIDE,
  coverPreviewAspectRatio?: number,
): Promise<Omit<CapturedFrame, "pixels">> {
  const photo = await output.capturePhoto({ flashMode: "off", enableShutterSound: false }, {});
  const full = await photo.toImageAsync().finally(() => photo.dispose());
  const longSide = Math.max(full.width, full.height);
  const scale = longSide > workingLongSide ? workingLongSide / longSide : 1;
  const resized = await full
    .resizeAsync(Math.round(full.width * scale), Math.round(full.height * scale))
    .finally(() => full.dispose());
  if (!coverPreviewAspectRatio) return { image: resized, scale };
  const image = await cropToCoveredAspectRatio(resized, coverPreviewAspectRatio).catch((error: unknown) => {
    resized.dispose();
    throw error;
  });
  if (image !== resized) resized.dispose();
  return { image, scale };
}

export async function captureFrame(
  output: CameraPhotoOutput,
  workingLongSide: number = WORKING_LONG_SIDE,
  coverPreviewAspectRatio?: number,
): Promise<CapturedFrame> {
  const { image, scale } = await capturePhotoImage(output, workingLongSide, coverPreviewAspectRatio);
  return { image, pixels: await imageToRgba(image), scale };
}

function scaledContour(contour: CardContour, scale: number): CardContour {
  const scalePoint = (point: Point) => ({ x: point.x * scale, y: point.y * scale });
  return {
    topLeft: scalePoint(contour.topLeft),
    topRight: scalePoint(contour.topRight),
    bottomRight: scalePoint(contour.bottomRight),
    bottomLeft: scalePoint(contour.bottomLeft),
  };
}

export async function liveImageToCapturedFrame(
  liveImage: Image,
  detection: CornerDetection | null,
  workingLongSide: number = WORKING_LONG_SIDE,
): Promise<CapturedFrame> {
  const longSide = Math.max(liveImage.width, liveImage.height);
  const scale = longSide > workingLongSide ? workingLongSide / longSide : 1;
  const image =
    scale === 1
      ? liveImage
      : await liveImage
          .resizeAsync(Math.round(liveImage.width * scale), Math.round(liveImage.height * scale))
          .finally(() => liveImage.dispose());
  const pixels = await imageToRgba(image).catch((error: unknown) => {
    image.dispose();
    throw error;
  });
  if (!detection) return { image, pixels, scale };
  return {
    image,
    pixels,
    scale,
    detection: detection.contour ? { ...detection, contour: scaledContour(detection.contour, scale) } : detection,
  };
}

export async function resizedPixels(image: Image, width: number, height: number): Promise<RgbaImage> {
  const resized = await image.resizeAsync(width, height);
  try {
    return await imageToRgba(resized);
  } finally {
    resized.dispose();
  }
}

function toRgbaBuffer(pixels: RgbaImage): ArrayBuffer {
  if (pixels.channelOrder !== "bgra") {
    const copy = new Uint8Array(pixels.data.length);
    copy.set(pixels.data);
    return copy.buffer;
  }
  const out = new Uint8Array(pixels.data.length);
  for (let i = 0; i < pixels.data.length; i += 4) {
    out[i] = pixels.data[i + 2];
    out[i + 1] = pixels.data[i + 1];
    out[i + 2] = pixels.data[i];
    out[i + 3] = 255;
  }
  return out.buffer;
}

export async function rgbaToImage(pixels: RgbaImage): Promise<Image> {
  return Images.loadFromRawPixelDataAsync({
    buffer: toRgbaBuffer(pixels),
    width: pixels.width,
    height: pixels.height,
    pixelFormat: "RGBA",
  });
}

export async function encodeJpegDataUrl(pixels: RgbaImage, quality: number): Promise<string> {
  const image = await rgbaToImage(pixels);
  try {
    const encoded = await image.toEncodedImageDataAsync("jpg", quality);
    return `data:image/jpeg;base64,${bytesToBase64(new Uint8Array(encoded.buffer))}`;
  } finally {
    image.dispose();
  }
}

export async function writeJpegTempFile(pixels: RgbaImage, quality: number): Promise<string> {
  const image = await rgbaToImage(pixels);
  try {
    return await imageToJpegTempFile(image, quality);
  } finally {
    image.dispose();
  }
}

export async function imageToJpegTempFile(image: Image, quality: number): Promise<string> {
  const path = await image.saveToTemporaryFileAsync("jpg", quality);
  return path.startsWith("file://") ? path : `file://${path}`;
}

export async function photoFileToCapturedFrame(
  fileUri: string,
  workingLongSide: number = WORKING_LONG_SIDE,
): Promise<CapturedFrame> {
  const full = await Images.loadFromFileAsync(decodeURIComponent(fileUri.replace(FILE_URI_SCHEME_PATTERN, "")));
  const scale = Math.min(1, workingLongSide / Math.max(full.width, full.height));
  const image = await full
    .resizeAsync(Math.round(full.width * scale), Math.round(full.height * scale))
    .finally(() => full.dispose());
  const pixels = await imageToRgba(image).catch((error: unknown) => {
    image.dispose();
    throw error;
  });
  return { image, pixels, scale };
}
