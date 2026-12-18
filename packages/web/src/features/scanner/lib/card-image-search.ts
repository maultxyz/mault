import {
  measureScanTiming,
  SCAN_SCOPE_GAME_KEY_FORM_FIELD,
  SCAN_SCOPE_LANG_FORM_FIELD,
} from "@magic-vault/shared";
import {
  searchByImage,
  searchByText,
  searchByVector,
} from "@/features/cards/api/card";
import { getCardById } from "@/features/cards/api/card-search";
import {
  canvasToBlob,
  extractCardImage,
} from "@/features/scanner/lib/card-detection";
import {
  detectAndDewarpCard,
  dewarpSettledCard,
} from "@/features/scanner/lib/client-vectorize";
import { detectStamp } from "@/features/scanner/lib/card-stamp";
import { appendClientOcrReadouts } from "@/features/scanner/lib/client-card-text";
import { detectPrintedFoilMarker } from "@/features/scanner/lib/printed-foil-marker";
import { printingMarksSampler } from "@/features/scanner/lib/printing-marks";
import { dewarpCard } from "@/features/scanner/lib/perspective-warp";
import { fullResolutionScanPhotoDataUrl } from "@/features/scanner/lib/full-resolution-scan-photo";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import {
  embedCanvas,
  rotateCanvas180,
} from "@/features/scanner/lib/milo-client";
import type {
  CardImageSearchExtras,
  ClientDewarpResult,
  MatchScope,
  OrientedCandidate,
  OrientedSearch,
  OrientedSearchPick,
  ScanAttemptOutcome,
  ScanOutcome,
} from "@/lib/interfaces/scanner";
import { scanLog } from "@/lib/scan-log";
import { IDENTIFY_REQUEST_OPTIONS } from "@/lib/constants/scanner";
import {
  closeCardSearchMatches,
  OCR_CROP_HEIGHT,
  OCR_CROP_WIDTH,
  searchScanOrientations,
  identifyScanImage,
  identifyScanWithConsensus,
  imageResultWithParallelText,
  hasCardMatch,
  IDENTIFY_IMAGE_REQUEST_TIMEOUTS_MS,
  isUnsureImageMatch,
  requestIdentifyWithRetries,
  resolveCardSearchMatches,
  RESOLVED_GAME_KEY_FORM_FIELD,
  ScanIdentifyRequestError,
  toScanMatchDetails,
  type CardContour,
  type CardTextSearchResult,
  appendPrintingMarksFormFields,
  type PrintingMarksPayload,
  type ScanOcrMode,
  type ScanOrientation,
  type ScanDetectionDiagnostics,
} from "@magic-vault/shared";

function appendMatchScope(formData: FormData, scope: MatchScope): void {
  if (scope.collectionGuid)
    formData.append("collectionGuid", scope.collectionGuid);
  else if (scope.pileScope) {
    formData.append(SCAN_SCOPE_GAME_KEY_FORM_FIELD, scope.pileScope.gameKey);
    formData.append(SCAN_SCOPE_LANG_FORM_FIELD, scope.pileScope.lang);
  }
  if (scope.preferredSetCodes?.length)
    formData.append(
      "preferredSetCodes",
      JSON.stringify(scope.preferredSetCodes),
    );
  if (scope.matchGameKeys?.length)
    formData.append("matchGameKeys", JSON.stringify(scope.matchGameKeys));
}

function buildSearchFormData(
  embedding: number[],
  scope: MatchScope,
  image?: Blob,
  printingMarks?: PrintingMarksPayload | null,
): FormData {
  const formData = new FormData();
  if (image) formData.append("image", image, "card.jpg");
  appendMatchScope(formData, scope);
  formData.append("embedding", JSON.stringify(embedding));
  appendPrintingMarksFormFields(formData, printingMarks);
  return formData;
}

async function searchBothOrientations(
  canvas: HTMLCanvasElement,
  checkBothOrientations: boolean,
  search: (
    canvas: HTMLCanvasElement,
    orientation: OrientedCandidate["orientation"],
  ) => Promise<OrientedSearch>,
): Promise<OrientedSearchPick> {
  return searchScanOrientations(checkBothOrientations, async (orientation) => {
    const oriented =
      orientation === "rotated" ? rotateCanvas180(canvas) : canvas;
    return {
      ...(await search(oriented, orientation)),
      canvas: oriented,
      orientation,
    };
  });
}

async function searchOrientationText(
  uprightOcrCrop: HTMLCanvasElement,
  orientation: OrientedCandidate["orientation"],
  embedding: number[],
  scope: MatchScope,
  created: HTMLCanvasElement[],
  collectionGameKey: string | undefined,
  printingMarks: PrintingMarksPayload | null,
  resolvedGameKey?: string,
): Promise<CardTextSearchResult | null> {
  const crop =
    orientation === "rotated"
      ? rotateCanvas180(uprightOcrCrop)
      : uprightOcrCrop;
  if (crop !== uprightOcrCrop) created.push(crop);
  try {
    const image = await canvasToBlob(crop);
    const formData = buildSearchFormData(embedding, scope, image, printingMarks);
    if (resolvedGameKey)
      formData.append(RESOLVED_GAME_KEY_FORM_FIELD, resolvedGameKey);
    await appendClientOcrReadouts(
      formData,
      crop,
      resolvedGameKey ?? collectionGameKey,
      image,
    );
    const result = await requestIdentifyWithRetries(() =>
      searchByText(formData, IDENTIFY_REQUEST_OPTIONS),
    );
    scanLog(
      `[scanner] OCR (${orientation}): name="${result.ocr?.readout.name ?? ""}" setLine="${result.ocr?.readout.setLine ?? ""}" number="${result.ocr?.readout.number ?? ""}" closestName=${result.ocr?.matchedName ? `"${result.ocr.matchedName}" (${(result.ocr.nameScore ?? 0).toFixed(2)})` : "none"} -> ${hasCardMatch(result) ? `matched ${result.data![0].cardId} at ${result.data![0].distance.toFixed(3)}` : "no match"}`,
    );
    return result;
  } catch (err) {
    console.error("[scanner] text search failed:", err);
    return null;
  }
}

function readCanvasPixels(canvas: HTMLCanvasElement): ImageData | null {
  if (!canvas.width || !canvas.height) return null;
  return (
    canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height) ??
    null
  );
}

export async function captureDewarpedCardImage(
  canvas: HTMLCanvasElement,
  refreshFrame: () => void,
): Promise<ImageData | null> {
  refreshFrame();
  const { dewarpedCanvas } = await detectAndDewarpCard(canvas, refreshFrame);
  if (!dewarpedCanvas) return null;
  try {
    return readCanvasPixels(dewarpedCanvas);
  } finally {
    releaseCanvases([dewarpedCanvas]);
  }
}

export function captureDewarpedCardImageAt(
  canvas: HTMLCanvasElement,
  refreshFrame: () => void,
  cardContour: CardContour,
): ImageData | null {
  refreshFrame();
  const dewarpedCanvas = dewarpCard(canvas, cardContour);
  try {
    return readCanvasPixels(dewarpedCanvas);
  } finally {
    releaseCanvases([dewarpedCanvas]);
  }
}

export function captureCardImageAtContour(
  canvas: HTMLCanvasElement,
  refreshFrame: () => void,
  cardContour: CardContour,
  outputWidth: number,
  outputHeight: number,
): ImageData | null {
  refreshFrame();
  const cardCanvas = dewarpCard(canvas, cardContour, outputWidth, outputHeight);
  try {
    return readCanvasPixels(cardCanvas);
  } finally {
    releaseCanvases([cardCanvas]);
  }
}

function knownCardOnPage(
  canvas: HTMLCanvasElement,
  cardContour: CardContour,
): ClientDewarpResult {
  return {
    detection: { cardPresent: true, contour: cardContour, confidence: 1, sharpness: null },
    dewarpedCanvas: dewarpCard(canvas, cardContour),
    frame: canvas,
  };
}

function buildImageSearchFormData(blob: Blob, scope: MatchScope): FormData {
  const formData = new FormData();
  formData.append("image", blob, "card.jpg");
  appendMatchScope(formData, scope);
  return formData;
}

async function toAttemptOutcome(
  best: OrientedSearchPick,
  { collectionGuid, pileScope, preferredFoilType }: MatchScope,
  scanWasDewarped: boolean,
  context: Pick<
    ScanAttemptOutcome,
    | "detectedContour"
    | "vectorizedOn"
    | "detection"
    | "ocr"
    | "lowConfidenceMatch"
    | "matchedBy"
    | "dewarpedCardImage"
    | "printedFoilMarker"
  >,
): Promise<ScanAttemptOutcome> {
  const resolved = await resolveCardSearchMatches(
    best.result,
    async (match) =>
      (
        await getCardById(
          match.cardId,
          collectionGuid,
          match.lang,
          match.gameKey ?? pileScope?.gameKey,
        )
      ).data,
    preferredFoilType,
  );
  const topDistance =
    best.result.data?.[0]?.distance ?? best.result.nearestDistance ?? null;
  const stampDetection = scanWasDewarped
    ? detectStamp(best.canvas, resolved.card)
    : null;
  return {
    ...resolved,
    ...context,
    lowConfidenceMatch: context.lowConfidenceMatch,
    stampDetection,
    printingMarks: best.result.printingMarks ?? null,
    debugImageUrl: best.canvas.toDataURL("image/jpeg", 0.8),
    search: best.result.diagnostics ?? null,
    orientation: best.orientation,
    embedding: best.embedding,
    topDistance,
  };
}

async function searchCardImage(
  canvas: HTMLCanvasElement,
  refreshFrame: () => void,
  contour: CardContour | null | undefined,
  scope: MatchScope,
  ocrMode: ScanOcrMode,
  checkBothOrientations: boolean,
  gameKey: string | undefined,
  preferredOrientation: ScanOrientation | null,
  knownCardContour: CardContour | null,
  extras: CardImageSearchExtras,
): Promise<ScanAttemptOutcome> {
  const created: HTMLCanvasElement[] = [];
  try {
    return await runCardImageSearch(
      created,
      canvas,
      refreshFrame,
      contour,
      scope,
      ocrMode,
      checkBothOrientations,
      gameKey,
      preferredOrientation,
      knownCardContour,
      extras,
    );
  } finally {
    releaseCanvases(created, [canvas]);
  }
}

async function runCardImageSearch(
  created: HTMLCanvasElement[],
  canvas: HTMLCanvasElement,
  refreshFrame: () => void,
  contour: CardContour | null | undefined,
  scope: MatchScope,
  ocrMode: ScanOcrMode,
  checkBothOrientations: boolean,
  gameKey: string | undefined,
  preferredOrientation: ScanOrientation | null,
  knownCardContour: CardContour | null,
  {
    settledCapture,
    onImageMatchBeforeText,
    onCardLocated,
    timing,
    savesFullResolutionPhoto,
    captureFullResolutionFrame,
    routesEarlyBeforeEveryScanText,
  }: CardImageSearchExtras,
): Promise<ScanAttemptOutcome> {
  let fullResolutionFrame = settledCapture?.fullResolutionFrame ?? null;
  const refreshFrameForPhoto = () => {
    refreshFrame();
    if (savesFullResolutionPhoto && captureFullResolutionFrame)
      fullResolutionFrame = captureFullResolutionFrame();
  };
  let fallbackReason = "card not detected";
  let detection: ScanDetectionDiagnostics = {
    cardDetected: false,
    sharpness: null,
    confidence: null,
    fallbackReason: null,
  };
  try {
    const {
      dewarpedCanvas,
      detection: corners,
      frame,
    } = await measureScanTiming(timing, "detectAndDewarp", async () => knownCardContour
      ? knownCardOnPage(canvas, knownCardContour)
      : settledCapture
        ? dewarpSettledCard(settledCapture)
        : await detectAndDewarpCard(canvas, refreshFrameForPhoto));
    detection = {
      cardDetected: corners.cardPresent,
      sharpness: corners.sharpness,
      confidence: corners.confidence,
      fallbackReason: null,
    };
    if (dewarpedCanvas) {
      created.push(dewarpedCanvas);
      const cardContour = corners.contour;
      if (cardContour) onCardLocated?.(cardContour);
      let uprightOcrCrop: HTMLCanvasElement | null = null;
      const ocrCrop = () => {
        if (!uprightOcrCrop && cardContour) {
          uprightOcrCrop = dewarpCard(
            frame,
            cardContour,
            OCR_CROP_WIDTH,
            OCR_CROP_HEIGHT,
          );
          created.push(uprightOcrCrop);
        }
        return uprightOcrCrop;
      };
      const printingMarksFor = printingMarksSampler(
        frame,
        cardContour,
        gameKey,
      );
      const readText = (
        orientation: OrientedCandidate["orientation"],
        embedding: number[],
        resolvedGameKey?: string,
      ) => {
        const crop = ocrCrop();
        return measureScanTiming(timing, "ocrAndTextSearch", () => crop
          ? searchOrientationText(
              crop,
              orientation,
              embedding,
              scope,
              created,
              gameKey,
              printingMarksFor(orientation),
              resolvedGameKey,
            )
          : Promise.resolve(null));
      };
      const readsTextWithImage = ocrMode === "every-scan" && !!cardContour;
      const orientedEmbeddings = new Map<
        ScanOrientation,
        { canvas: HTMLCanvasElement; embedding: Promise<number[]> }
      >();
      const orientedEmbedding = (orientation: ScanOrientation) => {
        const existing = orientedEmbeddings.get(orientation);
        if (existing) return existing;
        const oriented =
          orientation === "rotated"
            ? rotateCanvas180(dewarpedCanvas)
            : dewarpedCanvas;
        if (oriented !== dewarpedCanvas) created.push(oriented);
        const embedding = measureScanTiming(timing, "embedding", () => embedCanvas(oriented));
        embedding.catch(() => undefined);
        const entry = { canvas: oriented, embedding };
        orientedEmbeddings.set(orientation, entry);
        return entry;
      };
      const identified = await identifyScanImage<OrientedCandidate>({
        checkBothOrientations,
        preferredOrientation,
        ocrMode,
        routesEarlyBeforeEveryScanText,
        search: (orientation, reportImageResult) => measureScanTiming(timing, "imageSearch", async () => {
          const { canvas: oriented, embedding: embeddingRequest } =
            orientedEmbedding(orientation);
          const embedding = await embeddingRequest;
          if (checkBothOrientations)
            orientedEmbedding(orientation === "rotated" ? "upright" : "rotated");
          const vectorFormData = buildSearchFormData(
            embedding,
            scope,
            undefined,
            printingMarksFor(orientation),
          );
          const [result, textResult] = await imageResultWithParallelText(
            requestIdentifyWithRetries(
              ({ timeoutMs }) =>
                searchByVector(vectorFormData, {
                  ...IDENTIFY_REQUEST_OPTIONS,
                  ...(timeoutMs ? { timeoutMs } : {}),
                }),
              { timeoutsMs: IDENTIFY_IMAGE_REQUEST_TIMEOUTS_MS },
            ).then((imageResult) => {
              reportImageResult(imageResult, {
                canvas: oriented,
                orientation,
                result: imageResult,
                embedding,
              });
              return imageResult;
            }),
            readsTextWithImage ? readText(orientation, embedding) : undefined,
          );
          return {
            canvas: oriented,
            orientation,
            result,
            embedding,
            textResult,
          };
        }),
        readText: async (candidate) => {
          if (!candidate.embedding) return null;
          const result = await readText(
            candidate.orientation,
            candidate.embedding,
            candidate.result.data?.[0]?.gameKey,
          );
          return result
            ? { ...candidate, result, ocr: result.ocr ?? null }
            : null;
        },
        onImageMatchBeforeText: onImageMatchBeforeText
          ? (image) => {
              if (
                closeCardSearchMatches(image.result).some(
                  (match) => !match.card,
                )
              )
                return;
              void toAttemptOutcome(image, scope, true, {
                printedFoilMarker: detectPrintedFoilMarker(
                  frame,
                  cardContour,
                  image.orientation,
                  gameKey,
                ),
                detectedContour: corners.contour,
                dewarpedCardImage: null,
                vectorizedOn: "web",
                detection,
                ocr: null,
                lowConfidenceMatch: false,
                matchedBy: "embedding",
              })
                .then((attempt) =>
                  onImageMatchBeforeText(toScanOutcome(attempt, [attempt], 1)),
                )
                .catch((err) =>
                  console.error("[scanner] early route check failed:", err),
                );
            }
          : undefined,
      });
      scanLog(
        `[scanner] using AI card detection (confidence=${corners.confidence.toFixed(3)})`,
      );
      const pick = { ...identified.pick, alternate: identified.alternate };
      const printedFoilMarker = detectPrintedFoilMarker(
        frame,
        cardContour,
        pick.orientation,
        gameKey,
      );
      const outcome = await toAttemptOutcome(pick, scope, true, {
        printedFoilMarker,
        detectedContour: corners.contour,
        dewarpedCardImage: readCanvasPixels(dewarpedCanvas),
        vectorizedOn: "web",
        detection,
        ocr: identified.ocr,
        lowConfidenceMatch: identified.lowConfidenceMatch,
        matchedBy: identified.matchedBy,
      });
      return savesFullResolutionPhoto && cardContour
        ? {
            ...outcome,
            fullResolutionImageUrl: fullResolutionScanPhotoDataUrl(
              frame,
              fullResolutionFrame,
              cardContour,
              pick.orientation,
            ),
          }
        : outcome;
    }
    fallbackReason = `card not detected (cardPresent=${corners.cardPresent}, sharpness=${corners.sharpness ?? "n/a"})`;
  } catch (err) {
    if (err instanceof ScanIdentifyRequestError) throw err;
    fallbackReason = `client-side vectorization threw: ${err instanceof Error ? err.message : String(err)}`;
    console.error(
      "[scanner] client-side vectorization failed, falling back to server:",
      err,
    );
  }

  scanLog(`[scanner] using fallback scan region (${fallbackReason})`);
  const warpedCanvas = contour ? extractCardImage(canvas, contour) : canvas;
  created.push(warpedCanvas);
  const best = await searchBothOrientations(
    warpedCanvas,
    checkBothOrientations,
    async (oriented) => {
      const formData = buildImageSearchFormData(
        await canvasToBlob(oriented),
        scope,
      );
      const result = await requestIdentifyWithRetries(() =>
        searchByImage(formData, IDENTIFY_REQUEST_OPTIONS),
      );
      return { result, embedding: result.diagnostics?.embedding ?? null };
    },
  );
  created.push(best.canvas);
  if (best.alternate) created.push(best.alternate.canvas);

  return toAttemptOutcome(best, scope, false, {
    printedFoilMarker: null,
    detectedContour: null,
    dewarpedCardImage: null,
    vectorizedOn: "server",
    detection: { ...detection, fallbackReason },
    ocr: null,
    lowConfidenceMatch: isUnsureImageMatch(best.result),
    matchedBy: "embedding",
  });
}

function toScanOutcome(
  outcome: ScanAttemptOutcome,
  attempts: ScanAttemptOutcome[],
  matchesNeeded: number,
): ScanOutcome {
  const {
    card,
    debugImageUrl,
    fullResolutionImageUrl,
    detectedContour,
    vectorizedOn,
    dewarpedCardImage,
  } = outcome;
  return {
    card,
    alternativeMatches: card ? outcome.alternativeMatches : [],
    debugImageUrl,
    fullResolutionImageUrl,
    detectedContour,
    vectorizedOn,
    dewarpedCardImage,
    matchedOrientation: card && detectedContour ? outcome.orientation : null,
    ...toScanMatchDetails(outcome, attempts, matchesNeeded, vectorizedOn),
  };
}

export async function searchCardImageWithConsensus(
  canvas: HTMLCanvasElement,
  refreshFrame: () => void,
  contour: CardContour | null | undefined,
  scope: MatchScope,
  ocrMode: ScanOcrMode,
  matchesNeeded: number,
  checkBothOrientations: boolean,
  gameKey: string | undefined,
  preferredOrientation: ScanOrientation | null = null,
  knownCardContour: CardContour | null = null,
  extras: CardImageSearchExtras = {},
): Promise<ScanOutcome> {
  let settledCapture = extras.settledCapture ?? null;
  const result = await identifyScanWithConsensus(
    () => {
      const settledCaptureForAttempt = settledCapture;
      settledCapture = null;
      return searchCardImage(
        canvas,
        refreshFrame,
        contour,
        scope,
        ocrMode,
        checkBothOrientations,
        gameKey,
        preferredOrientation,
        knownCardContour,
        {
          timing: extras.timing,
          savesFullResolutionPhoto: extras.savesFullResolutionPhoto,
          captureFullResolutionFrame: extras.captureFullResolutionFrame,
          settledCapture: settledCaptureForAttempt,
          onImageMatchBeforeText:
            matchesNeeded <= 1 ? extras.onImageMatchBeforeText : undefined,
          routesEarlyBeforeEveryScanText: extras.routesEarlyBeforeEveryScanText,
        },
      );
    },
    (attempt) => attempt.card,
    matchesNeeded,
    (attempt) => attempt.noMatchReason,
  );
  return toScanOutcome(
    { ...result.attempt, card: result.card },
    result.attempts,
    matchesNeeded,
  );
}
