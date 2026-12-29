import {
  closeCardSearchMatches,
  CARD_DETECTION_RETRY_INTERVAL_MS,
  CARD_DETECTION_RETRY_TIMEOUT_MS,
  DEWARP_OUTPUT_SIZE,
  OCR_CROP_HEIGHT,
  OCR_CROP_WIDTH,
  detectCardStampRgba,
  detectPrintedFoilMarkerRgba,
  PRINTED_FOIL_MARKER_BANDS_BY_GAME_KEY,
  dewarpRgba,
  FULL_RESOLUTION_SCAN_PHOTO_JPEG_QUALITY,
  fullResolutionScanPhoto,
  getDefaultCardDewarpContour,
  identifyScanImage,
  measureScanTiming,
  type ScanTiming,
  identifyScanWithConsensus,
  imageResultWithParallelText,
  resolveCardSearchMatches,
  rotateRgba180,
  type CardContour,
  type CardTextSearchResult,
  printingMarksPayload,
  type PrintingMarksPayload,
  type CornerDetection,
  type ScanDetectionDiagnostics,
  type ScanRegion,
  toScanMatchDetails,
} from "@magic-vault/shared";
import {
  getCardById,
  searchByText,
  searchByVector,
} from "@/features/scanner/api/card-search";
import {
  CAPTURED_IMAGE_JPEG_QUALITY,
  OCR_IMAGE_JPEG_QUALITY,
} from "@/lib/constants/scanner";
import type {
  CapturedFrame,
  IdentifyOptions,
  IdentifyOutcome,
  MatchScope,
  OrientedPick,
  ReadOrientationText,
  ScanAttempt,
} from "@/lib/interfaces/scanner";
import { encodeJpegDataUrl, writeJpegTempFile } from "./frame";
import { detectCorners, embedCard } from "./inference";
import { delay } from "@/lib/delay";

async function detectWithRetry(
  capture: () => Promise<CapturedFrame>,
  minSharpness: number | undefined,
  timing: ScanTiming | undefined,
): Promise<{ frame: CapturedFrame; detection: CornerDetection }> {
  const start = Date.now();
  const captureAndDetect = async () => {
    const frame = await measureScanTiming(timing, "captureAndSettle", capture);
    const detection = frame.detection?.cardPresent
      ? frame.detection
      : await measureScanTiming(timing, "detectCorners", () => detectCorners(frame, minSharpness));
    return { frame, detection };
  };
  let captured = await captureAndDetect();
  while (
    !captured.detection.cardPresent &&
    Date.now() - start < CARD_DETECTION_RETRY_TIMEOUT_MS
  ) {
    await delay(CARD_DETECTION_RETRY_INTERVAL_MS);
    captured = await captureAndDetect();
  }
  return captured;
}

async function searchOrientationText(
  uprightOcrCrop: CapturedFrame["pixels"],
  orientation: OrientedPick["orientation"],
  embedding: number[],
  scope: MatchScope,
  printingMarks: PrintingMarksPayload | null,
  resolvedGameKey?: string,
): Promise<CardTextSearchResult | null> {
  const crop =
    orientation === "rotated" ? rotateRgba180(uprightOcrCrop) : uprightOcrCrop;
  try {
    const uri = await writeJpegTempFile(crop, OCR_IMAGE_JPEG_QUALITY);
    return await searchByText(embedding, scope, uri, printingMarks, resolvedGameKey);
  } catch {
    return null;
  }
}

async function attemptOnce(
  capture: () => Promise<CapturedFrame>,
  options: IdentifyOptions,
  scanRegion: ScanRegion,
): Promise<ScanAttempt> {
  const timing = options.timing;
  const { frame, detection: corners } = await detectWithRetry(
    capture,
    options.minSharpness,
    timing,
  );
  const detection: ScanDetectionDiagnostics = {
    cardDetected: corners.cardPresent,
    sharpness: corners.sharpness,
    confidence: corners.confidence,
    fallbackReason: null,
  };
  const contour =
    corners.contour ??
    getDefaultCardDewarpContour(frame.pixels.width, frame.pixels.height, scanRegion);
  if (!corners.contour) {
    detection.fallbackReason = `card not detected (cardPresent=${corners.cardPresent}, sharpness=${corners.sharpness ?? "n/a"})`;
  }

  const dewarped = measureScanTiming(timing, "dewarpAndEncode", () =>
    dewarpRgba(frame.pixels, contour, DEWARP_OUTPUT_SIZE),
  );
  const cardContour = corners.contour;
  const savesFullResolutionPhoto = !!options.savesFullResolutionPhoto && !!cardContour;
  const uprightCapturedImageUrl = savesFullResolutionPhoto
    ? null
    : measureScanTiming(timing, "dewarpAndEncode", () =>
        encodeJpegDataUrl(dewarped, CAPTURED_IMAGE_JPEG_QUALITY),
      ).catch(() => null);
  let uprightOcrCrop: CapturedFrame["pixels"] | null = null;
  const ocrCrop = (contourForCrop: CardContour) =>
    (uprightOcrCrop ??= dewarpRgba(
      frame.pixels,
      contourForCrop,
      OCR_CROP_WIDTH,
      OCR_CROP_HEIGHT,
    ));
  const printingMarksByOrientation = new Map<
    OrientedPick["orientation"],
    PrintingMarksPayload | null
  >();
  const printingMarksFor = (orientation: OrientedPick["orientation"]) => {
    if (!printingMarksByOrientation.has(orientation)) {
      printingMarksByOrientation.set(
        orientation,
        printingMarksPayload(frame.pixels, cardContour, options.gameKey, orientation),
      );
    }
    return printingMarksByOrientation.get(orientation) ?? null;
  };
  const readText: ReadOrientationText = (orientation, embedding, resolvedGameKey) => {
    if (!cardContour) return Promise.resolve(null);
    return measureScanTiming(timing, "ocrAndTextSearch", () =>
      searchOrientationText(
        ocrCrop(cardContour),
        orientation,
        embedding,
        options.scope,
        printingMarksFor(orientation),
        resolvedGameKey,
      ),
    );
  };
  const attemptFor = async (
    pick: OrientedPick,
    { ocr, matchedBy, lowConfidenceMatch }: Pick<ScanAttempt, "ocr" | "matchedBy" | "lowConfidenceMatch">,
    savesFullResolution: boolean,
  ): Promise<ScanAttempt> => {
    const resolved = await resolveCardSearchMatches(pick.result, (match) =>
      getCardById(
        match.cardId,
        options.scope.collectionGuid,
        match.lang,
        match.gameKey ?? options.scope.pileScope?.gameKey,
      ),
      options.scope.preferredFoilType ?? null,
    );
    return {
      ...resolved,
      detection,
      contour: corners.contour,
      orientation: pick.orientation,
      embedding: pick.embedding,
      pixels: pick.pixels,
      encodingCapturedImageUrl: pick.orientation === "upright" ? uprightCapturedImageUrl : null,
      fullResolutionPixels:
        savesFullResolution && cardContour
          ? fullResolutionScanPhoto(frame.pixels, cardContour, pick.orientation)
          : null,
      search: pick.result.diagnostics ?? null,
      topDistance:
        pick.result.data?.[0]?.distance ?? pick.result.nearestDistance ?? null,
      ocr,
      matchedBy,
      lowConfidenceMatch,
      printingMarks: pick.result.printingMarks ?? null,
      stampDetection:
        corners.contour && resolved.card?.stamps?.length
          ? detectCardStampRgba(pick.pixels, resolved.card)
          : null,
      printedFoilMarker:
        cardContour &&
        options.gameKey &&
        PRINTED_FOIL_MARKER_BANDS_BY_GAME_KEY[options.gameKey]
          ? detectPrintedFoilMarkerRgba(
              pick.orientation === "rotated"
                ? rotateRgba180(ocrCrop(cardContour))
                : ocrCrop(cardContour),
              options.gameKey,
            )
          : null,
    };
  };
  const { onImageMatchBeforeText } = options;
  const identified = await identifyScanImage<OrientedPick>({
    routesEarlyBeforeEveryScanText: options.routesEarlyBeforeEveryScanText,
    onImageMatchBeforeText: onImageMatchBeforeText
      ? (image) => {
          if (closeCardSearchMatches(image.result).some((match) => !match.card)) return;
          void attemptFor(image, { ocr: null, matchedBy: "embedding", lowConfidenceMatch: false }, false)
            .then((attempt) => toOutcome(attempt, [attempt], 1))
            .then(onImageMatchBeforeText)
            .catch((error: unknown) => console.warn("Early route check failed", error));
        }
      : undefined,
    checkBothOrientations: options.checkBothOrientations,
    preferredOrientation: options.preferredOrientation ?? null,
    ocrMode: cardContour ? options.ocrMode : "off",
    search: async (orientation, reportImageResult) => {
      const pixels =
        orientation === "rotated" ? rotateRgba180(dewarped) : dewarped;
      const embedding = await measureScanTiming(timing, "embedding", () => embedCard(pixels));
      const [result, textResult] = await imageResultWithParallelText(
        measureScanTiming(timing, "imageSearch", () =>
          searchByVector(embedding, options.scope, printingMarksFor(orientation)),
        ).then((imageResult) => {
          reportImageResult(imageResult, { pixels, orientation, embedding, result: imageResult, alternate: null });
          return imageResult;
        }),
        options.ocrMode === "every-scan" && cardContour
          ? readText(orientation, embedding)
          : undefined,
      );
      return { pixels, orientation, embedding, result, textResult, alternate: null };
    },
    readText: async (candidate) => {
      const result = await readText(
        candidate.orientation,
        candidate.embedding,
        candidate.result.data?.[0]?.gameKey,
      );
      return result ? { ...candidate, result, ocr: result.ocr ?? null } : null;
    },
  });
  return attemptFor(identified.pick, identified, savesFullResolutionPhoto);
}

async function encodeCapturedImage(attempt: ScanAttempt): Promise<string | null> {
  const fullResolutionImageUrl = attempt.fullResolutionPixels
    ? await encodeJpegDataUrl(
        attempt.fullResolutionPixels,
        Math.round(FULL_RESOLUTION_SCAN_PHOTO_JPEG_QUALITY * 100),
      ).catch(() => null)
    : null;
  const capturedImageUrl = fullResolutionImageUrl ?? (await attempt.encodingCapturedImageUrl);
  if (capturedImageUrl) return capturedImageUrl;
  if (!attempt.pixels) return null;
  return encodeJpegDataUrl(attempt.pixels, CAPTURED_IMAGE_JPEG_QUALITY).catch((error: unknown) => {
    console.warn("Scan photo could not be encoded", error);
    return null;
  });
}

async function toOutcome(
  attempt: ScanAttempt,
  attempts: ScanAttempt[],
  matchesNeeded: number,
): Promise<IdentifyOutcome> {
  const capturedImageUrl = await encodeCapturedImage(attempt);
  return {
    card: attempt.card,
    alternativeMatches: attempt.card ? attempt.alternativeMatches : [],
    capturedImageUrl,
    matchedOrientation: attempt.card && attempt.contour ? attempt.orientation : null,
    ...toScanMatchDetails(attempt, attempts, matchesNeeded, "web"),
  };
}

export async function identifyCard(
  capture: () => Promise<CapturedFrame>,
  options: IdentifyOptions,
  scanRegion: ScanRegion,
): Promise<IdentifyOutcome> {
  const capturedImages: CapturedFrame["image"][] = [];
  const captureAndTrackImage = async () => {
    const frame = await capture();
    capturedImages.push(frame.image);
    return frame;
  };
  try {
    const result = await identifyScanWithConsensus(
      () => attemptOnce(captureAndTrackImage, options, scanRegion),
      (attempt) => attempt.card,
      options.matchesNeeded,
      (attempt) => attempt.noMatchReason,
    );
    return await toOutcome(
      { ...result.attempt, card: result.card },
      result.attempts,
      options.matchesNeeded,
    );
  } finally {
    releaseImagesBeforeLatest(capturedImages);
  }
}

function releaseImagesBeforeLatest(images: CapturedFrame["image"][]): void {
  const latestImage = images.at(-1);
  for (const image of new Set(images)) {
    if (image !== latestImage) image.dispose();
  }
}
