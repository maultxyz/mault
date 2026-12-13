import {
  MULTI_CARD_ASPECT_MAX,
  MULTI_CARD_ASPECT_MIN,
  MULTI_CARD_EDGE_MARGIN_RATIO,
  MULTI_CARD_MAX_AREA_VS_MEDIAN,
  MULTI_CARD_MAX_CARDS,
  MULTI_CARD_MERGE_IOMIN,
  MULTI_CARD_MERGE_IOU,
  MULTI_CARD_MIN_AREA_VS_MEDIAN,
  MULTI_CARD_MIN_AREA_RATIO,
  MULTI_CARD_MIN_OPPOSITE_EDGE_RATIO,
  MULTI_CARD_VERIFY_MIN_IOU,
  MULTI_CARD_VERIFY_WINDOW_SCALE,
  MULTI_CARD_WINDOW_SCALES,
  MULTI_CARD_WINDOW_STRIDE_RATIO,
} from "./constants/multi-card.constant";
import type { MultiCardCandidate, PixelBox } from "./interfaces/multi-card.interface";
import type { CardContour, Point } from "./interfaces/scanner.interface";
import { contourToPoints, quadArea } from "./vision";

function windowStarts(length: number, size: number, maxStride: number): number[] {
  const travel = length - size;
  if (travel <= 0) return [0];
  const steps = Math.ceil(travel / maxStride);
  return Array.from({ length: steps + 1 }, (_, step) => Math.round((travel * step) / steps));
}

export function multiCardProposalWindows(width: number, height: number): PixelBox[] {
  const windows: PixelBox[] = [];
  for (const scale of MULTI_CARD_WINDOW_SCALES) {
    const windowWidth = Math.min(width, Math.round(width * scale));
    const windowHeight = Math.min(height, Math.round(height * scale));
    const strideX = Math.max(1, Math.round(windowWidth * MULTI_CARD_WINDOW_STRIDE_RATIO));
    const strideY = Math.max(1, Math.round(windowHeight * MULTI_CARD_WINDOW_STRIDE_RATIO));
    for (const y of windowStarts(height, windowHeight, strideY)) {
      for (const x of windowStarts(width, windowWidth, strideX)) {
        windows.push({ x, y, width: windowWidth, height: windowHeight });
      }
    }
  }
  return windows;
}

export function offsetContour(contour: CardContour, offset: Point): CardContour {
  const shift = (point: Point): Point => ({ x: point.x + offset.x, y: point.y + offset.y });
  return {
    topLeft: shift(contour.topLeft),
    topRight: shift(contour.topRight),
    bottomRight: shift(contour.bottomRight),
    bottomLeft: shift(contour.bottomLeft),
  };
}

export function contourBounds(contour: CardContour): PixelBox {
  const points = contourToPoints(contour);
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

export function cardQuadAspect(contour: CardContour): number {
  const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
  const horizontal =
    (distance(contour.topLeft, contour.topRight) + distance(contour.bottomLeft, contour.bottomRight)) / 2;
  const vertical =
    (distance(contour.topLeft, contour.bottomLeft) + distance(contour.topRight, contour.bottomRight)) / 2;
  const longSide = Math.max(horizontal, vertical);
  return longSide > 0 ? Math.min(horizontal, vertical) / longSide : 0;
}

function isConvexAndSymmetricQuad(contour: CardContour): boolean {
  const points = contourToPoints(contour);
  let sign = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const c = points[(i + 2) % points.length];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (cross === 0 || !Number.isFinite(cross)) return false;
    const currentSign = Math.sign(cross);
    if (sign !== 0 && sign !== currentSign) return false;
    sign = currentSign;
  }
  const lengths = points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    return Math.hypot(next.x - point.x, next.y - point.y);
  });
  if (Math.min(...lengths) <= 0) return false;
  return (
    Math.min(lengths[0], lengths[2]) / Math.max(lengths[0], lengths[2]) >= MULTI_CARD_MIN_OPPOSITE_EDGE_RATIO &&
    Math.min(lengths[1], lengths[3]) / Math.max(lengths[1], lengths[3]) >= MULTI_CARD_MIN_OPPOSITE_EDGE_RATIO
  );
}

export function isCompleteCardInWindow(contour: CardContour, windowWidth: number, windowHeight: number): boolean {
  const marginX = windowWidth * MULTI_CARD_EDGE_MARGIN_RATIO;
  const marginY = windowHeight * MULTI_CARD_EDGE_MARGIN_RATIO;
  const insideWindow = contourToPoints(contour).every(
    (point) =>
      point.x > marginX && point.x < windowWidth - marginX && point.y > marginY && point.y < windowHeight - marginY,
  );
  if (!insideWindow) return false;
  if (!isConvexAndSymmetricQuad(contour)) return false;
  const aspect = cardQuadAspect(contour);
  if (aspect < MULTI_CARD_ASPECT_MIN || aspect > MULTI_CARD_ASPECT_MAX) return false;
  return quadArea(contourToPoints(contour)) >= windowWidth * windowHeight * MULTI_CARD_MIN_AREA_RATIO;
}

export function boxIntersectionOverUnion(a: PixelBox, b: PixelBox): number {
  const overlapWidth = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const overlapHeight = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const overlap = overlapWidth * overlapHeight;
  const union = a.width * a.height + b.width * b.height - overlap;
  return union > 0 ? overlap / union : 0;
}

function boxIntersectionOverMinArea(a: PixelBox, b: PixelBox): number {
  const overlapWidth = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const overlapHeight = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const minArea = Math.min(a.width * a.height, b.width * b.height);
  return minArea > 0 ? (overlapWidth * overlapHeight) / minArea : 0;
}

function boxContainsPoint(box: PixelBox, point: Point): boolean {
  return point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height;
}

function boxCenter(box: PixelBox): Point {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export function mergeCardCandidates(candidates: MultiCardCandidate[]): MultiCardCandidate[] {
  const ranked = [...candidates].sort((a, b) => b.confidence - a.confidence);
  const kept: { candidate: MultiCardCandidate; bounds: PixelBox }[] = [];
  for (const candidate of ranked) {
    const bounds = contourBounds(candidate.contour);
    const center = boxCenter(bounds);
    const duplicate = kept.some(
      (existing) =>
        boxIntersectionOverUnion(existing.bounds, bounds) > MULTI_CARD_MERGE_IOU ||
        boxIntersectionOverMinArea(existing.bounds, bounds) > MULTI_CARD_MERGE_IOMIN ||
        boxContainsPoint(existing.bounds, center) ||
        boxContainsPoint(bounds, boxCenter(existing.bounds)),
    );
    if (!duplicate) kept.push({ candidate, bounds });
    if (kept.length >= MULTI_CARD_MAX_CARDS) break;
  }
  return sortCardsInReadingOrder(kept.map((entry) => entry.candidate));
}

export function filterCardCandidateAreaOutliers(candidates: MultiCardCandidate[]): MultiCardCandidate[] {
  if (candidates.length < 3) return candidates;
  const withAreas = candidates.map((candidate) => ({ candidate, area: quadArea(contourToPoints(candidate.contour)) }));
  const sortedAreas = withAreas.map(({ area }) => area).sort((a, b) => a - b);
  const median = sortedAreas[Math.floor(sortedAreas.length / 2)];
  if (median <= 0) return candidates;
  return withAreas
    .filter(({ area }) => area >= median * MULTI_CARD_MIN_AREA_VS_MEDIAN && area <= median * MULTI_CARD_MAX_AREA_VS_MEDIAN)
    .map(({ candidate }) => candidate);
}

export function sortCardsInReadingOrder(candidates: MultiCardCandidate[]): MultiCardCandidate[] {
  if (candidates.length === 0) return [];
  const withBounds = candidates.map((candidate) => ({ candidate, bounds: contourBounds(candidate.contour) }));
  const heights = withBounds.map((entry) => entry.bounds.height).sort((a, b) => a - b);
  const rowHeight = heights[Math.floor(heights.length / 2)] / 2;
  const byTop = [...withBounds].sort((a, b) => boxCenter(a.bounds).y - boxCenter(b.bounds).y);
  const rows: (typeof withBounds)[] = [];
  for (const entry of byTop) {
    const row = rows[rows.length - 1];
    if (row && boxCenter(entry.bounds).y - boxCenter(row[0].bounds).y <= rowHeight) row.push(entry);
    else rows.push([entry]);
  }
  return rows.flatMap((row) =>
    row.sort((a, b) => boxCenter(a.bounds).x - boxCenter(b.bounds).x).map((entry) => entry.candidate),
  );
}

export function multiCardVerifyWindow(contour: CardContour, width: number, height: number): PixelBox {
  const bounds = contourBounds(contour);
  const center = boxCenter(bounds);
  const scale = MULTI_CARD_VERIFY_WINDOW_SCALE * Math.max(bounds.width / width, bounds.height / height);
  const windowWidth = Math.min(width, Math.round(width * scale));
  const windowHeight = Math.min(height, Math.round(height * scale));
  const clamp = (value: number, max: number) => Math.min(Math.max(0, Math.round(value)), max);
  return {
    x: clamp(center.x - windowWidth / 2, width - windowWidth),
    y: clamp(center.y - windowHeight / 2, height - windowHeight),
    width: windowWidth,
    height: windowHeight,
  };
}

export function isSameCardDetection(a: CardContour, b: CardContour): boolean {
  return boxIntersectionOverUnion(contourBounds(a), contourBounds(b)) >= MULTI_CARD_VERIFY_MIN_IOU;
}
