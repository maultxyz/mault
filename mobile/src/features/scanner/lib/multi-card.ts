import {
  contourToPoints,
  isCompleteCardInWindow,
  isSameCardDetection,
  mergeCardCandidates,
  MULTI_CARD_VERIFY_MAX_PASSES,
  multiCardProposalWindows,
  multiCardVerifyWindow,
  offsetContour,
  quadArea,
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

const MIN_CANDIDATE_CONFIDENCE = 0.65;
const MIN_OPPOSITE_EDGE_RATIO = 0.72;
const MIN_AREA_VS_MEDIAN = 0.5;
const MAX_AREA_VS_MEDIAN = 1.8;

function cropImage(image: Image, box: PixelBox): Promise<Image> {
  return image.cropAsync(box.x, box.y, box.x + box.width, box.y + box.height);
}

function edgeLength(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function isPlausibleCardQuad(contour: CardContour): boolean {
  const points = contourToPoints(contour);
  if (points.length !== 4) return false;

  // Reject non-convex / twisted quads
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const p0 = points[i];
    const p1 = points[(i + 1) % 4];
    const p2 = points[(i + 2) % 4];
    const cross = (p1.x - p0.x) * (p2.y - p1.y) - (p1.y - p0.y) * (p2.x - p1.x);
    if (cross === 0) return false;
    const currentSign = cross > 0 ? 1 : -1;
    if (sign === 0) sign = currentSign;
    else if (sign !== currentSign) return false;
  }

  // Reject heavily skewed trapezoids
  const e0 = edgeLength(points[0], points[1]);
  const e1 = edgeLength(points[1], points[2]);
  const e2 = edgeLength(points[2], points[3]);
  const e3 = edgeLength(points[3], points[0]);
  if (Math.min(e0, e1, e2, e3) <= 0) return false;

  const pairA = Math.min(e0, e2) / Math.max(e0, e2);
  const pairB = Math.min(e1, e3) / Math.max(e1, e3);
  return pairA >= MIN_OPPOSITE_EDGE_RATIO && pairB >= MIN_OPPOSITE_EDGE_RATIO;
}

function filterAreaOutliers(candidates: MultiCardCandidate[]): MultiCardCandidate[] {
  if (candidates.length < 3) return candidates;
  const withAreas = candidates.map((candidate) => ({
    candidate,
    area: quadArea(contourToPoints(candidate.contour)),
  }));
  const sortedAreas = withAreas.map((item) => item.area).sort((a, b) => a - b);
  const median = sortedAreas[Math.floor(sortedAreas.length / 2)];
  if (median <= 0) return candidates;

  return withAreas
    .filter(({ area }) => area >= median * MIN_AREA_VS_MEDIAN && area <= median * MAX_AREA_VS_MEDIAN)
    .map(({ candidate }) => candidate);
}

async function detectCompleteCardInWindow(frame: CapturedFrame, window: PixelBox): Promise<MultiCardCandidate | null> {
  const crop = await cropImage(frame.image, window);
  const detection = await detectCornersInImage(crop, window.width, window.height);
  if (!detection.cardPresent || detection.confidence < MIN_CANDIDATE_CONFIDENCE || !detection.contour) return null;
  if (!isCompleteCardInWindow(detection.contour, window.width, window.height)) return null;
  if (!isPlausibleCardQuad(detection.contour)) return null;
  return { contour: offsetContour(detection.contour, window), confidence: detection.confidence };
}

async function verifyCandidate(frame: CapturedFrame, candidate: MultiCardCandidate): Promise<MultiCardCandidate | null> {
  const { width, height } = frame.pixels;
  let current = candidate;
  for (let pass = 0; pass < MULTI_CARD_VERIFY_MAX_PASSES; pass++) {
    const refined = await detectCompleteCardInWindow(frame, multiCardVerifyWindow(current.contour, width, height));
    if (!refined) return null;
    if (isSameCardDetection(current.contour, refined.contour)) return refined;
    current = refined;
  }
  return null;
}

export async function findCardsInFrame(
  frame: CapturedFrame,
  onProgress: (done: number, total: number) => void,
): Promise<CardContour[]> {
  const windows = multiCardProposalWindows(frame.pixels.width, frame.pixels.height);
  const candidates: MultiCardCandidate[] = [];
  for (const [index, window] of windows.entries()) {
    const candidate = await detectCompleteCardInWindow(frame, window);
    if (candidate) candidates.push(candidate);
    onProgress(index + 1, windows.length);
  }
  const proposals = mergeCardCandidates(candidates);
  const total = windows.length + proposals.length;
  const verified: MultiCardCandidate[] = [];
  for (const [index, proposal] of proposals.entries()) {
    const candidate = await verifyCandidate(frame, proposal);
    if (candidate) verified.push(candidate);
    onProgress(windows.length + index + 1, total);
  }
  return filterAreaOutliers(mergeCardCandidates(verified)).map((candidate) => candidate.contour);
}

export async function identifyCardInFrame(
  frame: CapturedFrame,
  contour: CardContour,
  options: IdentifyOptions,
  scanRegion: ScanRegion,
): Promise<IdentifyOutcome> {
  const window = multiCardVerifyWindow(contour, frame.pixels.width, frame.pixels.height);
  const image = await cropImage(frame.image, window);
  const cardFrame: CapturedFrame = { image, pixels: await imageToRgba(image), scale: frame.scale };
  return identifyCard(async () => cardFrame, options, scanRegion);
}
