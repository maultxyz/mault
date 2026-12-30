import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import {
  drawScanPageCardRegion,
  straightCardCropOnPage,
} from "@/features/scanner/lib/scan-image-file";
import { withScanPageBitmap } from "@/features/scanner/lib/scan-page-source";
import { scanLog } from "@/lib/scan-log";
import {
  MM_PER_INCH,
  SCANNER_HELPER_DPI,
  SCAN_PAGE_BACKGROUND_SAMPLE_PX,
  SCAN_PAGE_CARD_CROP_MARGIN_MM,
  SHOW_SCAN_LOGS,
  SCAN_PAGE_ORIENTATION_SAMPLE_HEIGHT_PX,
  SCAN_PAGE_ORIENTATION_SAMPLE_WIDTH_PX,
  SCAN_PAGE_SAVED_IMAGE_MAX_DIMENSION_PX,
  SCAN_PAGE_SAVED_IMAGE_QUALITY,
} from "@/lib/constants/scanner";
import type {
  QuarterTurns,
  ScanPageMirrorAxis,
  ScanPageOtherSideCard,
  ScanPageOtherSideImage,
  ScanPageSource,
} from "@/lib/interfaces/scanner";
import type { CardContour } from "@magic-vault/shared";

export function scanPageImageDataUrl(page: ScanPageSource): Promise<string | undefined> {
  return withScanPageBitmap(page, (bitmap) => drawScanPageImageDataUrl(bitmap));
}

function drawScanPageImageDataUrl(bitmap: ImageBitmap): string | undefined {
  const canvas = document.createElement("canvas");
  try {
    const scale = Math.min(
      1,
      SCAN_PAGE_SAVED_IMAGE_MAX_DIMENSION_PX / Math.max(bitmap.width, bitmap.height),
    );
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return undefined;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", SCAN_PAGE_SAVED_IMAGE_QUALITY);
  } catch (error) {
    console.error("[scanner] encoding the scanned page failed:", error);
    return undefined;
  } finally {
    releaseCanvases([canvas]);
  }
}

export function scanPageCardCropDataUrl(
  page: ScanPageSource,
  cardOnPage: CardContour,
  dpi: number = SCANNER_HELPER_DPI,
): Promise<string | undefined> {
  return withScanPageBitmap(page, (bitmap) => drawScanPageCardCropDataUrl(bitmap, cardOnPage, dpi));
}

function drawScanPageCardCropDataUrl(
  bitmap: ImageBitmap,
  cardOnPage: CardContour,
  dpi: number,
): string | undefined {
  const canvas = document.createElement("canvas");
  try {
    const crop = straightCardCropOnPage(
      cardOnPage,
      (SCAN_PAGE_CARD_CROP_MARGIN_MM / MM_PER_INCH) * dpi,
    );
    const scale = Math.min(
      1,
      SCAN_PAGE_SAVED_IMAGE_MAX_DIMENSION_PX / Math.max(crop.width, crop.height),
    );
    canvas.width = Math.max(1, Math.round(crop.width * scale));
    canvas.height = Math.max(1, Math.round(crop.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return drawScanPageImageDataUrl(bitmap);
    context.fillStyle = scanPageBackgroundColor(bitmap);
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
    context.rotate(-crop.angleRadians);
    context.drawImage(bitmap, -crop.center.x, -crop.center.y);
    return canvas.toDataURL("image/jpeg", SCAN_PAGE_SAVED_IMAGE_QUALITY);
  } finally {
    releaseCanvases([canvas]);
  }
}

function scanPageBackgroundColor(bitmap: ImageBitmap): string {
  const canvas = document.createElement("canvas");
  try {
    const scale = SCAN_PAGE_BACKGROUND_SAMPLE_PX / Math.max(bitmap.width, bitmap.height);
    canvas.width = Math.max(2, Math.round(bitmap.width * scale));
    canvas.height = Math.max(2, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return "rgb(255, 255, 255)";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const ring: number[][] = [];
    const pixelAt = (x: number, y: number) => {
      const offset = (y * canvas.width + x) * 4;
      return [data[offset], data[offset + 1], data[offset + 2]];
    };
    for (let x = 0; x < canvas.width; x++) ring.push(pixelAt(x, 0), pixelAt(x, canvas.height - 1));
    for (let y = 1; y < canvas.height - 1; y++) ring.push(pixelAt(0, y), pixelAt(canvas.width - 1, y));
    const median = (channel: number) =>
      ring.map((pixel) => pixel[channel]).sort((a, b) => a - b)[Math.floor(ring.length / 2)];
    return `rgb(${median(0)}, ${median(1)}, ${median(2)})`;
  } finally {
    releaseCanvases([canvas]);
  }
}

export async function scanPageCardImageDataUrl(
  page: ScanPageSource,
  otherSideCard?: ScanPageOtherSideCard,
  dpi: number = SCANNER_HELPER_DPI,
): Promise<ScanPageOtherSideImage> {
  try {
    const region = await drawScanPageCardRegion(page, otherSideCard, false, dpi);
    releaseCanvases([region.canvas]);
    return {
      imageUrl: region.cardContourOnPage
        ? await scanPageCardCropDataUrl(page, region.cardContourOnPage, dpi)
        : await scanPageImageDataUrl(page),
      mirrorAxis: region.otherSideMirrorAxis,
    };
  } catch (error) {
    console.error("[scanner] cropping the card from the scanned page failed:", error);
    return { imageUrl: await scanPageImageDataUrl(page) };
  }
}

export function backQuarterTurnsFor(
  frontQuarterTurns: QuarterTurns,
  backMirrorAxis: ScanPageMirrorAxis,
): QuarterTurns {
  return (
    backMirrorAxis === "horizontal" ? (4 - frontQuarterTurns) % 4 : (6 - frontQuarterTurns) % 4
  ) as QuarterTurns;
}

export async function logScannedPageSize(
  page: File,
  requestedWidthMm: number | undefined,
  requestedHeightMm: number | undefined,
  hasBackSide: boolean,
  dpi: number,
): Promise<void> {
  if (!SHOW_SCAN_LOGS) return;
  const bitmap = await createImageBitmap(page);
  const toMm = (pixels: number) => ((pixels / dpi) * MM_PER_INCH).toFixed(0);
  scanLog(
    `[document-scan] scanner returned ${toMm(bitmap.width)} x ${toMm(bitmap.height)} mm ` +
      `(requested ${requestedWidthMm ?? "?"} x ${requestedHeightMm ?? "?"} mm), ` +
      `back side ${hasBackSide ? "received" : "not scanned"}`,
  );
  bitmap.close();
}

async function loadImage(imageUrl: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = imageUrl;
  await image.decode();
  return image;
}

function drawTurned(
  image: HTMLImageElement,
  quarterTurns: QuarterTurns,
  canvasWidth: number,
  canvasHeight: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not get canvas context");
  const sidewaysTurn = quarterTurns % 2 === 1;
  const drawnWidth = sidewaysTurn ? canvasHeight : canvasWidth;
  const drawnHeight = sidewaysTurn ? canvasWidth : canvasHeight;
  context.translate(canvasWidth / 2, canvasHeight / 2);
  context.rotate((quarterTurns * Math.PI) / 2);
  context.drawImage(image, -drawnWidth / 2, -drawnHeight / 2, drawnWidth, drawnHeight);
  return canvas;
}

function grayscaleSample(image: HTMLImageElement, quarterTurns: QuarterTurns): number[] {
  const canvas = drawTurned(
    image,
    quarterTurns,
    SCAN_PAGE_ORIENTATION_SAMPLE_WIDTH_PX,
    SCAN_PAGE_ORIENTATION_SAMPLE_HEIGHT_PX,
  );
  try {
    const { data } = canvas
      .getContext("2d")!
      .getImageData(0, 0, canvas.width, canvas.height);
    const luminance: number[] = [];
    for (let index = 0; index < data.length; index += 4) {
      luminance.push(0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2]);
    }
    return luminance;
  } finally {
    releaseCanvases([canvas]);
  }
}

export function normalizedCorrelation(first: number[], second: number[]): number {
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const firstMean = mean(first);
  const secondMean = mean(second);
  let product = 0;
  let firstSquares = 0;
  let secondSquares = 0;
  first.forEach((value, index) => {
    const firstDeviation = value - firstMean;
    const secondDeviation = second[index] - secondMean;
    product += firstDeviation * secondDeviation;
    firstSquares += firstDeviation * firstDeviation;
    secondSquares += secondDeviation * secondDeviation;
  });
  const scale = Math.sqrt(firstSquares * secondSquares);
  return scale > 0 ? product / scale : 0;
}

export function quarterTurnsMatchingReference(
  sampleTurned: (quarterTurns: QuarterTurns) => number[],
  reference: number[],
  imageIsPortrait: boolean,
  referenceIsPortrait: boolean,
): QuarterTurns {
  const candidates: QuarterTurns[] = imageIsPortrait === referenceIsPortrait ? [0, 2] : [1, 3];
  return candidates.reduce((best, candidate) =>
    normalizedCorrelation(sampleTurned(candidate), reference) >
    normalizedCorrelation(sampleTurned(best), reference)
      ? candidate
      : best,
  );
}

export async function quarterTurnsToMatchImage(
  imageUrl: string,
  referenceImageUrl: string,
): Promise<QuarterTurns> {
  const [image, referenceImage] = await Promise.all([
    loadImage(imageUrl),
    loadImage(referenceImageUrl),
  ]);
  return quarterTurnsMatchingReference(
    (quarterTurns) => grayscaleSample(image, quarterTurns),
    grayscaleSample(referenceImage, 0),
    image.naturalHeight >= image.naturalWidth,
    referenceImage.naturalHeight >= referenceImage.naturalWidth,
  );
}

export async function turnImageDataUrl(
  imageUrl: string,
  quarterTurns: QuarterTurns,
): Promise<string> {
  if (quarterTurns === 0) return imageUrl;
  const image = await loadImage(imageUrl);
  const sidewaysTurn = quarterTurns % 2 === 1;
  const canvas = drawTurned(
    image,
    quarterTurns,
    sidewaysTurn ? image.naturalHeight : image.naturalWidth,
    sidewaysTurn ? image.naturalWidth : image.naturalHeight,
  );
  try {
    return canvas.toDataURL("image/jpeg", SCAN_PAGE_SAVED_IMAGE_QUALITY);
  } finally {
    releaseCanvases([canvas]);
  }
}

export async function orientDocumentScanImages(
  savedImageUrl: string | undefined,
  scannedBackImageUrl: string | undefined,
  matchedCardImageUrl: string | null,
  fallbackImageUrl: string,
  backMirrorAxis: ScanPageMirrorAxis = "horizontal",
): Promise<{ capturedImageUrl: string; capturedBackImageUrl: string | undefined }> {
  if (!savedImageUrl || !matchedCardImageUrl) {
    return { capturedImageUrl: savedImageUrl ?? fallbackImageUrl, capturedBackImageUrl: scannedBackImageUrl };
  }
  try {
    const quarterTurns = await quarterTurnsToMatchImage(savedImageUrl, matchedCardImageUrl);
    const backQuarterTurns = backQuarterTurnsFor(quarterTurns, backMirrorAxis);
    return {
      capturedImageUrl: await turnImageDataUrl(savedImageUrl, quarterTurns),
      capturedBackImageUrl: scannedBackImageUrl
        ? await turnImageDataUrl(scannedBackImageUrl, backQuarterTurns)
        : undefined,
    };
  } catch (error) {
    console.error("[scanner] turning the scanned page upright failed:", error);
    return { capturedImageUrl: savedImageUrl, capturedBackImageUrl: scannedBackImageUrl };
  }
}
