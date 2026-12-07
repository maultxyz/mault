import { describe, expect, it } from "vitest";
import {
  layoutScannerPlatform,
  planScannerPlatform,
  scannerPlatformBoardPanels,
} from "@/features/build/lib/scanner-platform";

function countsByKey(plan: ReturnType<typeof planScannerPlatform>) {
  return Object.fromEntries(
    plan.baseParts.map((part) => [part.key, part.count]),
  );
}

describe("planScannerPlatform", () => {
  const [arduinoFarEnd, arduinoSorterEnd] = scannerPlatformBoardPanels(
    "uno_r4",
    "bare",
  );

  it("rounds each measurement up to whole panels and fills the grid", () => {
    const plan = planScannerPlatform(300, 160, arduinoFarEnd);

    expect(plan.panelsAcrossWidth).toBe(5);
    expect(plan.panelsAlongLength).toBe(3);
    expect(plan.grewForBoardPanel).toBe(false);
    expect(countsByKey(plan)).toEqual({
      cornerA: 2,
      cornerB: 2,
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
    expect(planScannerPlatform(295, 100, arduinoFarEnd).panelsAcrossWidth).toBe(5);
  });

  it("treats an exact multiple of the panel size as fitting", () => {
    const plan = planScannerPlatform(294, 156.8, arduinoSorterEnd);

    expect(plan.panelsAcrossWidth).toBe(3);
    expect(plan.panelsAlongLength).toBe(2);
    expect(plan.grewForBoardPanel).toBe(false);
  });

  it("grows the platform when the board panel position has no slot", () => {
    const farEndPlan = planScannerPlatform(150, 100, arduinoFarEnd);
    expect(farEndPlan.panelsAcrossWidth).toBe(3);
    expect(farEndPlan.panelsAlongLength).toBe(2);
    expect(farEndPlan.grewForBoardPanel).toBe(false);
    expect(countsByKey(farEndPlan)).toEqual({
      cornerA: 2,
      cornerB: 2,
      interior: 1,
      board: 1,
    });

    const sidePanel = scannerPlatformBoardPanels("esp32", "breakout").find(
      (panel) => panel.position === "sideOneEdge",
    );
    if (!sidePanel) throw new Error("missing side panel");
    const sidePlan = planScannerPlatform(150, 100, sidePanel);
    expect(sidePlan.panelsAcrossWidth).toBe(3);
    expect(sidePlan.panelsAlongLength).toBe(3);
    expect(sidePlan.grewForBoardPanel).toBe(true);
    expect(countsByKey(sidePlan)).toEqual({
      cornerA: 2,
      cornerB: 2,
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
      cornerA: 2,
      cornerB: 2,
      endEdge: 1,
      board: 1,
    });
  });

  it("offers the ESP32 breakout only on the side edges", () => {
    expect(
      scannerPlatformBoardPanels("esp32", "breakout").map(
        (panel) => panel.position,
      ),
    ).toEqual(["sideOneEdge", "sideTwoEdge"]);

    const [sideOne] = scannerPlatformBoardPanels("esp32", "breakout");
    expect(countsByKey(planScannerPlatform(300, 170, sideOne))).toEqual({
      cornerA: 2,
      cornerB: 2,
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

  it("draws the top shelf as a full grid of shelf panels", () => {
    const [sideOne] = scannerPlatformBoardPanels("esp32", "breakout");
    const plan = planScannerPlatform(300, 170, sideOne);
    const drawn: Record<string, number> = {};
    for (const cell of layoutScannerPlatform(plan, null).flat())
      drawn[cell.key] = (drawn[cell.key] ?? 0) + 1;

    expect(drawn).toEqual(
      Object.fromEntries(plan.shelfParts.map((part) => [part.key, part.count])),
    );
    expect(plan.shelfParts.map((part) => [part.partName, part.plate, part.count])).toEqual([
      ["scanner shelf panel - corner A (sorter end side 1, far end side 2)", 27, 2],
      ["scanner shelf panel - corner B (far end side 1, sorter end side 2)", 27, 2],
      ["scanner shelf panel - far end edge", 27, 3],
      ["scanner shelf panel - side edge", 27, 2],
      ["scanner shelf panel - interior", 28, 6],
    ]);
  });

  it("puts corner A at the sorter end of side 1 and turns the opposite corners", () => {
    const [sideOne] = scannerPlatformBoardPanels("esp32", "breakout");
    const layout = layoutScannerPlatform(
      planScannerPlatform(300, 170, sideOne),
      sideOne,
    );

    expect(layout.map((row) => row.map((cell) => cell.key))).toEqual([
      ["cornerB", "endEdge", "endEdge", "endEdge", "cornerA"],
      ["board", "interior", "interior", "interior", "sideEdge"],
      ["cornerA", "interior", "interior", "interior", "cornerB"],
    ]);
    expect(layout[0][4].isTurned).toBe(true);
    expect(layout[2][4].isTurned).toBe(true);
    expect(layout[2][0].isTurned).toBe(false);
  });
});
