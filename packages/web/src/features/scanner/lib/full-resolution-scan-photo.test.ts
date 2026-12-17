import { liveScanFrameSize } from "@/features/scanner/lib/canvas-fit";
import { scaleCardContour } from "@/features/scanner/lib/full-resolution-scan-photo";
import { describe, expect, it } from "vitest";

describe("live scan frames", () => {
  it("keeps 1080p and smaller cameras at their own size", () => {
    expect(liveScanFrameSize(1920, 1080)).toEqual({ width: 1920, height: 1080 });
    expect(liveScanFrameSize(1280, 720)).toEqual({ width: 1280, height: 720 });
  });

  it("works on 4K cameras at 1080p", () => {
    expect(liveScanFrameSize(3840, 2160)).toEqual({ width: 1920, height: 1080 });
  });

  it("maps a contour found on the live frame onto the full resolution frame", () => {
    const contour = {
      topLeft: { x: 100, y: 50 },
      topRight: { x: 300, y: 50 },
      bottomRight: { x: 300, y: 330 },
      bottomLeft: { x: 100, y: 330 },
    };
    expect(scaleCardContour(contour, 2, 2)).toEqual({
      topLeft: { x: 200, y: 100 },
      topRight: { x: 600, y: 100 },
      bottomRight: { x: 600, y: 660 },
      bottomLeft: { x: 200, y: 660 },
    });
  });
});
