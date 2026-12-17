import { describe, expect, it } from "vitest";
import { FEEDER_SCAN_LANE_INITIAL_STATE } from "@/lib/constants/scanner";
import type { FeederCardSpan } from "@/lib/interfaces/scanner";
import { feederCardSpan, nextFeederScanLane } from "./feeder-scan-lane";

const centredCard: FeederCardSpan = { leftMm: 76, rightMm: 140, pageWidthMm: 216 };

function expectSpan(span: FeederCardSpan, leftMm: number, rightMm: number, pageWidthMm: number) {
  expect(span.leftMm).toBeCloseTo(leftMm);
  expect(span.rightMm).toBeCloseTo(rightMm);
  expect(span.pageWidthMm).toBeCloseTo(pageWidthMm);
}

function laneAfter(spans: FeederCardSpan[]) {
  return spans.reduce(nextFeederScanLane, FEEDER_SCAN_LANE_INITIAL_STATE);
}

describe("feederCardSpan", () => {
  const cardOnPage = {
    topLeft: { x: 100, y: 50 },
    topRight: { x: 300, y: 50 },
    bottomRight: { x: 300, y: 400 },
    bottomLeft: { x: 100, y: 400 },
  };

  it("measures the card across the scanner's width", () => {
    const span = feederCardSpan({
      cardOnPage,
      pageWidthPx: 1000,
      pageHeightPx: 2000,
      rotationDegrees: 0,
      dpi: 254,
    });
    expectSpan(span, 10, 30, 100);
  });

  it("maps a turned page back to the scanner's width", () => {
    const span = feederCardSpan({
      cardOnPage,
      pageWidthPx: 1000,
      pageHeightPx: 2000,
      rotationDegrees: 90,
      dpi: 254,
    });
    expectSpan(span, 5, 40, 200);
  });

  it("mirrors the width for an upside down page", () => {
    const span = feederCardSpan({
      cardOnPage,
      pageWidthPx: 1000,
      pageHeightPx: 2000,
      rotationDegrees: 180,
      dpi: 254,
    });
    expectSpan(span, 70, 90, 100);
  });
});

describe("nextFeederScanLane", () => {
  it("keeps the full width until enough cards were seen", () => {
    expect(laneAfter([centredCard, centredCard]).widthMm).toBeNull();
  });

  it("narrows to a centred strip around the cards seen", () => {
    const lane = laneAfter([centredCard, centredCard, centredCard]);
    expect(lane.widthMm).toBe(80);
  });

  it("covers the widest offset from the centre", () => {
    const offCentre: FeederCardSpan = { leftMm: 60, rightMm: 124, pageWidthMm: 216 };
    const lane = laneAfter([centredCard, offCentre, centredCard]);
    expect(lane.widthMm).toBe(115);
  });

  it("goes back to the full width for good once a card touches the edge", () => {
    const touchingEdge: FeederCardSpan = { leftMm: 0.5, rightMm: 64, pageWidthMm: 85 };
    const narrowed = laneAfter([centredCard, centredCard, centredCard]);
    const failed = nextFeederScanLane(narrowed, touchingEdge);
    expect(failed.widthMm).toBeNull();
    expect(nextFeederScanLane(failed, centredCard).widthMm).toBeNull();
  });
});
