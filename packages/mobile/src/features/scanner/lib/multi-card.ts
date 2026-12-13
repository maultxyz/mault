import {
  contourToPoints,
  isCompleteCardInWindow,
  isSameCardDetection,
  mergeCardCandidates,
  MULTI_CARD_VERIFY_MAX_PASSES,
  multiCardProposalWindows,
  multiCardVerifyWindow,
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

const MIN_CANDIDATE_CONFIDENCE = 0.65;
const MIN_AREA_VS_MEDIAN = 0.5;
const MAX_AREA_VS_MEDIAN = 1.8;

function cropImage(image: Image, box: PixelBox): Promise<Image> {
  return image.cropAsync(box.x, box.y, box.x + box.width, box.y + box.height);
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

async function detectCompleteCardInWindow(frame: CapturedFrame, window: PixelBox): Promise<MultiCardCandidate | null> {
  const crop = await cropImage(frame.image, window);
  const detection = await detectCornersInImage(crop, window.width, window.height);
  if (!detection.cardPresent || detection.confidence < MIN_CANDIDATE_CONFIDENCE || !detection.contour) return null;
  if (!isCompleteCardInWindow(detection.contour, window.width, window.height)) return null;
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
  const merged = mergeCardCandidates(verified);
  return filterAreaOutliers(merged).map((candidate) => candidate.contour);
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
