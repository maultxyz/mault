import { describe, expect, it } from "vitest";
import {
  layoutScannerDeck,
  layoutScannerPlatform,
  planScannerPlatform,
  scannerPlatformBoardPanels,
} from "@/features/build/lib/scanner-platform";

function countsByKey(plan: ReturnType<typeof planScannerPlatform>) {
  return Object.fromEntries(
    plan.baseParts.map((part) => [part.key, part.count]),
  );
}

function breakoutPanelAt(position: string) {
  const panel = scannerPlatformBoardPanels("esp32", "breakout").find(
    (breakoutPanel) => breakoutPanel.position === position,
  );
  if (!panel) throw new Error(`missing breakout panel at ${position}`);
  return panel;
}

function frameCountsByKey(plan: ReturnType<typeof planScannerPlatform>) {
  return Object.fromEntries(
    plan.frameParts.map((part) => [part.key, part.count]),
  );
}

describe("planScannerPlatform", () => {
  const [arduinoFarEnd, arduinoSorterEnd] = scannerPlatformBoardPanels(
    "uno_r4",
    "bare",
  );

  it("rounds each measurement up to whole panels and fills the grid", () => {
    const plan = planScannerPlatform(310, 170, arduinoFarEnd);

    expect(plan.panelsAcrossWidth).toBe(5);
    expect(plan.panelsAlongLength).toBe(3);
    expect(plan.grewForBoardPanel).toBe(false);
    expect(countsByKey(plan)).toEqual({
      sorterJoinCornerSideOne: 1,
      sorterJoinCornerSideTwo: 1,
      cornerA: 1,
      cornerB: 1,
      endEdge: 2,
      sideEdge: 2,
      interior: 6,
      board: 1,
    });
    expect(plan.baseParts.reduce((sum, part) => sum + part.count, 0)).toBe(
      plan.totalPanels,
    );
    expect(plan.shelfParts.reduce((sum, part) => sum + part.count, 0)).toBe(
      plan.totalPanels,
    );
  });

  it("always uses an odd number of panels across", () => {
    for (const widthMm of [1, 98, 99, 196, 197, 294, 295, 392, 393, 490])
      expect(
        planScannerPlatform(widthMm, 100, arduinoFarEnd).panelsAcrossWidth % 2,
      ).toBe(1);
    expect(planScannerPlatform(196, 100, arduinoFarEnd).panelsAcrossWidth).toBe(3);
    expect(planScannerPlatform(307, 100, arduinoFarEnd).panelsAcrossWidth).toBe(5);
  });

  it("treats an exact multiple of the panel size plus the overhang as fitting", () => {
    const plan = planScannerPlatform(306, 168.8, arduinoSorterEnd);

    expect(plan.panelsAcrossWidth).toBe(3);
    expect(plan.panelsAlongLength).toBe(2);
    expect(plan.grewForBoardPanel).toBe(false);
    expect(plan.maxFeederWidthMm).toBe(306);
    expect(plan.maxFeederLengthMm).toBeCloseTo(168.8);
  });

  it("fits a 12 by 5.5 inch fi-7160 on 3 panels across", () => {
    const plan = planScannerPlatform(304.8, 139.7, arduinoFarEnd);

    expect(plan.panelsAcrossWidth).toBe(3);
    expect(plan.panelsAlongLength).toBe(2);
  });

  it.each([
    {
      widthMm: 304.8,
      lengthMm: 139.7,
      across: 3,
      along: 2,
      frame: { girderEndTab: 2, girderEndSlot: 2, shortJoistTwoPanels: 4 },
      deck: { cornerA: 2, cornerB: 2, endEdge: 2 },
    },
    {
      widthMm: 400,
      lengthMm: 200,
      across: 5,
      along: 3,
      frame: {
        girderEndTab: 2,
        girderEndSlot: 2,
        girderMiddleTwoRows: 2,
        joistEndTab: 6,
        joistEndSlot: 6,
      },
      deck: { cornerA: 2, cornerB: 2, endEdge: 6, sideEdge: 2, interior: 3 },
    },
    {
      widthMm: 400,
      lengthMm: 280,
      across: 5,
      along: 4,
      frame: {
        girderEndTab: 2,
        girderEndSlot: 2,
        girderMiddleTwoRows: 2,
        joistEndTab: 6,
        joistEndSlot: 6,
        joistMiddleOnePanel: 6,
      },
      deck: { cornerA: 2, cornerB: 2, endEdge: 6, sideEdge: 4, interior: 6 },
    },
    {
      widthMm: 600,
      lengthMm: 360,
      across: 7,
      along: 5,
      frame: {
        girderEndTab: 2,
        girderEndSlot: 2,
        girderMiddleTwoRows: 4,
        joistEndTab: 8,
        joistEndSlot: 8,
        joistMiddleTwoPanels: 8,
      },
      deck: { cornerA: 2, cornerB: 2, endEdge: 10, sideEdge: 6, interior: 15 },
    },
  ])(
    "frames and decks a $along x $across platform",
    ({ widthMm, lengthMm, across, along, frame, deck }) => {
      const plan = planScannerPlatform(widthMm, lengthMm, arduinoFarEnd);

      expect(plan.panelsAcrossWidth).toBe(across);
      expect(plan.panelsAlongLength).toBe(along);
      expect(frameCountsByKey(plan)).toEqual({ tower: 4, ...frame });
      expect(
        Object.fromEntries(plan.shelfParts.map((part) => [part.key, part.count])),
      ).toEqual(deck);
    },
  );

  it("grows the platform when the board panel position has no slot", () => {
    const farEndPlan = planScannerPlatform(150, 100, arduinoFarEnd);
    expect(farEndPlan.panelsAcrossWidth).toBe(3);
    expect(farEndPlan.panelsAlongLength).toBe(2);
    expect(farEndPlan.grewForBoardPanel).toBe(false);
    expect(countsByKey(farEndPlan)).toEqual({
      sorterJoinCornerSideOne: 1,
      sorterJoinCornerSideTwo: 1,
      cornerA: 1,
      cornerB: 1,
      interior: 1,
      board: 1,
    });

    const sidePlan = planScannerPlatform(
      150,
      100,
      breakoutPanelAt("sideOneEdge"),
    );
    expect(sidePlan.panelsAcrossWidth).toBe(3);
    expect(sidePlan.panelsAlongLength).toBe(3);
    expect(sidePlan.grewForBoardPanel).toBe(true);
    expect(countsByKey(sidePlan)).toEqual({
      sorterJoinCornerSideOne: 1,
      sorterJoinCornerSideTwo: 1,
      cornerA: 1,
      cornerB: 1,
      endEdge: 1,
      sideEdge: 1,
      interior: 2,
      board: 1,
    });
  });

  it("fits an interior board panel in the sorter end row", () => {
    const interiorPanel = scannerPlatformBoardPanels("raspberry-pi", "bare")[1];
    const plan = planScannerPlatform(150, 100, interiorPanel);

    expect(plan.panelsAcrossWidth).toBe(3);
    expect(plan.panelsAlongLength).toBe(2);
    expect(countsByKey(plan)).toEqual({
      sorterJoinCornerSideOne: 1,
      sorterJoinCornerSideTwo: 1,
      cornerA: 1,
      cornerB: 1,
      endEdge: 1,
      board: 1,
    });
  });

  it("defaults the ESP32 breakout to a far end corner so a 2 panel long platform fits it", () => {
    const breakoutPanels = scannerPlatformBoardPanels("esp32", "breakout");
    expect(breakoutPanels.map((panel) => panel.position)).toEqual([
      "farEndCornerSideOne",
      "farEndCornerSideTwo",
      "interior",
      "sideOneEdge",
      "sideTwoEdge",
    ]);

    const fi7160Plan = planScannerPlatform(304.8, 139.7, breakoutPanels[0]);
    expect(fi7160Plan.panelsAcrossWidth).toBe(3);
    expect(fi7160Plan.panelsAlongLength).toBe(2);
    expect(fi7160Plan.grewForBoardPanel).toBe(false);
    expect(countsByKey(fi7160Plan)).toEqual({
      sorterJoinCornerSideOne: 1,
      sorterJoinCornerSideTwo: 1,
      cornerA: 1,
      endEdge: 1,
      interior: 1,
      board: 1,
    });
    expect(
      layoutScannerPlatform(fi7160Plan, breakoutPanels[0]).map((row) =>
        row.map((cell) => cell.key),
      ),
    ).toEqual([
      ["board", "endEdge", "cornerA"],
      ["sorterJoinCornerSideOne", "interior", "sorterJoinCornerSideTwo"],
    ]);

    const sideTwoCornerLayout = layoutScannerPlatform(
      fi7160Plan,
      breakoutPanels[1],
    );
    expect(sideTwoCornerLayout[0].map((cell) => cell.key)).toEqual([
      "cornerB",
      "endEdge",
      "board",
    ]);

    const sideOne = breakoutPanelAt("sideOneEdge");
    expect(countsByKey(planScannerPlatform(310, 170, sideOne))).toEqual({
      sorterJoinCornerSideOne: 1,
      sorterJoinCornerSideTwo: 1,
      cornerA: 1,
      cornerB: 1,
      endEdge: 3,
      sideEdge: 1,
      interior: 6,
      board: 1,
    });
  });
});

describe("layoutScannerPlatform", () => {
  const boards = [
    ["uno_r4", "bare"],
    ["esp32", "bare"],
    ["esp32", "breakout"],
    ["raspberry-pi", "bare"],
  ] as const;
  const sizes = [
    [150, 100],
    [300, 170],
    [520, 400],
  ] as const;

  it("draws exactly the parts the table lists", () => {
    for (const [boardType, mountType] of boards)
      for (const boardPanel of scannerPlatformBoardPanels(boardType, mountType))
        for (const [widthMm, lengthMm] of sizes) {
          const plan = planScannerPlatform(widthMm, lengthMm, boardPanel);
          const drawn: Record<string, number> = {};
          for (const cell of layoutScannerPlatform(plan, boardPanel).flat())
            drawn[cell.key] = (drawn[cell.key] ?? 0) + 1;
          expect(drawn).toEqual(countsByKey(plan));
        }
  });

  it("draws the deck with end edges at both ends, turned at the sorter end", () => {
    const sideOne = breakoutPanelAt("sideOneEdge");
    for (const [widthMm, lengthMm] of sizes) {
      const plan = planScannerPlatform(widthMm, lengthMm, sideOne);
      const drawn: Record<string, number> = {};
      for (const cell of layoutScannerDeck(plan).flat())
        drawn[cell.key] = (drawn[cell.key] ?? 0) + 1;
      expect(drawn).toEqual(
        Object.fromEntries(plan.shelfParts.map((part) => [part.key, part.count])),
      );
    }

    const layout = layoutScannerDeck(planScannerPlatform(310, 170, sideOne));
    expect(layout.map((row) => row.map((cell) => cell.key))).toEqual([
      ["cornerB", "endEdge", "endEdge", "endEdge", "cornerA"],
      ["sideEdge", "interior", "interior", "interior", "sideEdge"],
      ["cornerA", "endEdge", "endEdge", "endEdge", "cornerB"],
    ]);
    expect(layout[0][1].isTurned).toBe(false);
    expect(layout[2][1].isTurned).toBe(true);
    expect(
      planScannerPlatform(310, 170, sideOne).shelfParts.map((part) => [
        part.partName,
        part.plate,
      ]),
    ).toEqual([
      ["scanner deck - corner A", 27],
      ["scanner deck - corner B", 27],
      ["scanner deck - end edge", 27],
      ["scanner deck - side edge", 28],
      ["scanner deck - interior", 28],
    ]);
  });

  it("puts the sorter join corners at the sorter end and turns corner A at the far end", () => {
    const sideOne = breakoutPanelAt("sideOneEdge");
    const layout = layoutScannerPlatform(
      planScannerPlatform(310, 170, sideOne),
      sideOne,
    );

    expect(layout.map((row) => row.map((cell) => cell.key))).toEqual([
      ["cornerB", "endEdge", "endEdge", "endEdge", "cornerA"],
      ["board", "interior", "interior", "interior", "sideEdge"],
      [
        "sorterJoinCornerSideOne",
        "interior",
        "interior",
        "interior",
        "sorterJoinCornerSideTwo",
      ],
    ]);
    expect(layout[0][4].isTurned).toBe(true);
    expect(layout[2][4].isTurned).toBe(false);
    expect(layout[2][0].isTurned).toBe(false);
  });
});
