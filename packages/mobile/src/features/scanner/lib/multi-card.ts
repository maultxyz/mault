import {
  contourToPoints,
  isCompleteCardInWindow,
  mergeCardCandidates,
  multiCardProposalWindows,
  multiCardRefineWindow,
  offsetContour,
  type CardContour,
  type MultiCardCandidate,
  type PixelBox,
  type ScanRegion,
} from "@magic-vault/shared";
import type { Image } from "react-native-nitro-image";
import type { CapturedFrame, IdentifyOptions, IdentifyOutcome } from "@/lib/interfaces/scanner";
import { imageToRgba } from "./frame";
import { identifyCard } from "./identify";
import { detectCornersInImage } from "./inference";

//Adding box limits
const MIN_CANDIDATE_CONFIDENCE = 0.65;
const MIN_CARD_ASPECT_RATIO = 0.55; //
const MAX_CARD_ASPECT_RATIO = 0.85;
const MIN_OPPOSITE_EDGE_RATIO = 0.72;
const MIN_AREA_VS_MEDIAN = 0.5;
const MAX_AREA_VS_MEDIAN = 1.8;

function cropImage(image: Image, box: PixelBox): Promise<Image> {
  return image.cropAsync(box.x, box.y, box.x + box.width, box.y + box.height);
}

function edgeLength(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function quadArea(contour: CardContour): number {
  const pts = contourToPoints(contour);
  if (pts.length !== 4) return 0;
  let sum = 0;
  for (let i = 0; i < 4; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % 4];
    sum += curr.x * next.y - next.x * curr.y;
  }
  return Math.abs(sum) / 2;
}

function isPlausibleCardQuad(contour: CardContour): boolean {
  const pts = contourToPoints(contour);
  if (pts.length !== 4) return false;

  // Line below checks for Convex corners. no acute angles allowed
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % 4];
    const p2 = pts[(i + 2) % 4];
    const cross = (p1.x - p0.x) * (p2.y - p1.y) - (p1.y - p0.y) * (p2.x - p1.x);
    if (cross === 0) return false;
    const currentSign = cross > 0 ? 1 : -1;
    if (sign === 0) sign = currentSign;
    else if (sign !== currentSign) return false;
  }

  // adds checks for opposite edge lengths. must be semi equal.
  const e0 = edgeLength(pts[0], pts[1]);
  const e1 = edgeLength(pts[1], pts[2]);
  const e2 = edgeLength(pts[2], pts[3]);
  const e3 = edgeLength(pts[3], pts[0]);
  if (Math.min(e0, e1, e2, e3) <= 0) return false;

  const pairA = Math.min(e0, e2) / Math.max(e0, e2);
  const pairB = Math.min(e1, e3) / Math.max(e1, e3);
  if (pairA < MIN_OPPOSITE_EDGE_RATIO || pairB < MIN_OPPOSITE_EDGE_RATIO) return false;

  // checks for aspect ratio
  const sideA = (e0 + e2) / 2;
  const sideB = (e1 + e3) / 2;
  const aspect = Math.min(sideA, sideB) / Math.max(sideA, sideB);
  return aspect >= MIN_CARD_ASPECT_RATIO && aspect <= MAX_CARD_ASPECT_RATIO;
}

function filterAreaOutliers(candidates: MultiCardCandidate[]): MultiCardCandidate[] {
  if (candidates.length < 3) return candidates;
  const withAreas = candidates.map((candidate) => ({ candidate, area: quadArea(candidate.contour) }));
  const sortedAreas = withAreas.map((item) => item.area).sort((a, b) => a - b);
  const median = sortedAreas[Math.floor(sortedAreas.length / 2)];
  if (median <= 0) return candidates;

  return withAreas
    .filter(({ area }) => area >= median * MIN_AREA_VS_MEDIAN && area <= median * MAX_AREA_VS_MEDIAN)
    .map(({ candidate }) => candidate);
}

export async function findCardsInFrame(
  frame: CapturedFrame,
  onProgress: (done: number, total: number) => void,
): Promise<CardContour[]> {
  const { width, height } = frame.pixels;
  const windows = multiCardProposalWindows(width, height);
  const candidates: MultiCardCandidate[] = [];
  for (const [index, window] of windows.entries()) {
    const crop = await cropImage(frame.image, window);
    const detection = await detectCornersInImage(crop, window.width, window.height);
    if (
      detection.cardPresent &&
      detection.confidence >= MIN_CANDIDATE_CONFIDENCE &&
      detection.contour &&
      isCompleteCardInWindow(detection.contour, window.width, window.height) &&
      isPlausibleCardQuad(detection.contour)
    ) {
      candidates.push({ contour: offsetContour(detection.contour, window), confidence: detection.confidence });
    }
    onProgress(index + 1, windows.length);
  }
  const merged = mergeCardCandidates(candidates);
  return filterAreaOutliers(merged).map((candidate) => candidate.contour);
}

export async function identifyCardInFrame(
  frame: CapturedFrame,
  contour: CardContour,
  options: IdentifyOptions,
  scanRegion: ScanRegion,
): Promise<IdentifyOutcome> {
  const window = multiCardRefineWindow(contour, frame.pixels.width, frame.pixels.height);
  const image = await cropImage(frame.image, window);
  const cardFrame: CapturedFrame = { image, pixels: await imageToRgba(image), scale: frame.scale };
  return identifyCard(async () => cardFrame, options, scanRegion);
}