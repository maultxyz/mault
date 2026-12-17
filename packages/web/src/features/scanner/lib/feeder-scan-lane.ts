import {
  FEEDER_SCAN_LANE_EDGE_MARGIN_MM,
  FEEDER_SCAN_LANE_LEARNING_CARD_COUNT,
  FEEDER_SCAN_LANE_MARGIN_MM,
  FEEDER_SCAN_LANE_STEP_MM,
  MM_PER_INCH,
} from "@/lib/constants/scanner";
import type {
  FeederCardSpan,
  FeederCardSpanInput,
  FeederScanLaneState,
} from "@/lib/interfaces/scanner";
import { DESKTOP_DOCUMENT_SCANNER_MIN_FEED_WIDTH_MM, type Point } from "@magic-vault/shared";

function unrotatedX(
  point: Point,
  unrotatedWidthPx: number,
  rotationDegrees: FeederCardSpanInput["rotationDegrees"],
): number {
  if (rotationDegrees === 90) return point.y;
  if (rotationDegrees === 180) return unrotatedWidthPx - point.x;
  if (rotationDegrees === 270) return unrotatedWidthPx - point.y;
  return point.x;
}

export function feederCardSpan({
  cardOnPage,
  pageWidthPx,
  pageHeightPx,
  rotationDegrees,
  dpi,
}: FeederCardSpanInput): FeederCardSpan {
  const isSideways = rotationDegrees === 90 || rotationDegrees === 270;
  const unrotatedWidthPx = isSideways ? pageHeightPx : pageWidthPx;
  const xs = [
    cardOnPage.topLeft,
    cardOnPage.topRight,
    cardOnPage.bottomRight,
    cardOnPage.bottomLeft,
  ].map((corner) => unrotatedX(corner, unrotatedWidthPx, rotationDegrees));
  const millimetresPerPixel = MM_PER_INCH / dpi;
  return {
    leftMm: Math.min(...xs) * millimetresPerPixel,
    rightMm: Math.max(...xs) * millimetresPerPixel,
    pageWidthMm: unrotatedWidthPx * millimetresPerPixel,
  };
}

export function nextFeederScanLane(
  lane: FeederScanLaneState,
  span: FeederCardSpan,
): FeederScanLaneState {
  const touchesPageEdge =
    span.leftMm < FEEDER_SCAN_LANE_EDGE_MARGIN_MM ||
    span.rightMm > span.pageWidthMm - FEEDER_SCAN_LANE_EDGE_MARGIN_MM;
  if (touchesPageEdge) {
    return lane.widthMm === null ? lane : { ...lane, widthMm: null, hasFailed: true };
  }
  if (lane.hasFailed) return lane;
  const pageCentreMm = span.pageWidthMm / 2;
  const halfWidthMm = Math.max(
    lane.halfWidthMm,
    Math.max(Math.abs(span.leftMm - pageCentreMm), Math.abs(span.rightMm - pageCentreMm)) +
      FEEDER_SCAN_LANE_MARGIN_MM,
  );
  const observedCardCount = lane.observedCardCount + 1;
  if (observedCardCount < FEEDER_SCAN_LANE_LEARNING_CARD_COUNT) {
    return { ...lane, observedCardCount, halfWidthMm };
  }
  const widthMm = Math.max(
    DESKTOP_DOCUMENT_SCANNER_MIN_FEED_WIDTH_MM,
    Math.ceil((halfWidthMm * 2) / FEEDER_SCAN_LANE_STEP_MM) * FEEDER_SCAN_LANE_STEP_MM,
  );
  return {
    observedCardCount,
    halfWidthMm,
    widthMm: widthMm < span.pageWidthMm || lane.widthMm !== null ? widthMm : null,
    hasFailed: false,
  };
}
