import { describe, expect, it } from "vitest";
import { cardHoverActionsPlacement } from "@/features/cards/lib/card-hover-actions-position";

const toolbar = { width: 200, height: 32 };
const viewport = { width: 1200, height: 800 };

describe("cardHoverActionsPlacement", () => {
  it("centers on the card and straddles its bottom edge", () => {
    expect(
      cardHoverActionsPlacement({ anchor: { bottom: 500, left: 400, right: 600 }, toolbar, viewport }),
    ).toEqual({ top: 484, left: 400 });
  });

  it("stays inside the window next to the left edge", () => {
    expect(
      cardHoverActionsPlacement({ anchor: { bottom: 500, left: 0, right: 120 }, toolbar, viewport }),
    ).toEqual({ top: 484, left: 8 });
  });

  it("stays inside the window near the right and bottom edges", () => {
    expect(
      cardHoverActionsPlacement({ anchor: { bottom: 900, left: 1100, right: 1220 }, toolbar, viewport }),
    ).toEqual({ top: 760, left: 992 });
  });
});
