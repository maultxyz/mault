import {
  SCANNER_PLATFORM_BASE_CORNER_PANELS_PER_PART,
  SCANNER_PLATFORM_BOARD_PANELS,
  SCANNER_PLATFORM_CORNER_PANELS_PER_PART,
  SCANNER_PLATFORM_DECK_PANEL_KEYS,
  SCANNER_PLATFORM_FRAME_PART_KEYS,
  SCANNER_PLATFORM_FRAME_PARTS,
  SCANNER_PLATFORM_GIRDER_RUNS,
  SCANNER_PLATFORM_MAX_FEEDER_OVERHANG_PER_SIDE_MM,
  SCANNER_PLATFORM_MIN_PANELS_PER_SIDE,
  SCANNER_PLATFORM_PANEL_KEYS,
  SCANNER_PLATFORM_PANEL_LENGTH_MM,
  SCANNER_PLATFORM_PANEL_WIDTH_MM,
  SCANNER_PLATFORM_PANELS,
  SCANNER_PLATFORM_PANELS_SPANNED_BY_FRAME_ENDS,
  SCANNER_PLATFORM_PANELS_SPANNED_BY_SHORT_JOIST,
  SCANNER_PLATFORM_PART_CELL_CLASSES,
  SCANNER_PLATFORM_ROUNDING_TOLERANCE_MM,
  SCANNER_PLATFORM_SHELF_PANELS,
  SCANNER_PLATFORM_TOWER_COUNT,
  isPiBoard,
} from "@/lib/constants/build";
import type {
  BoardType,
  Esp32MountType,
  ScannerPlatformBoardPanel,
  ScannerPlatformDeckPanelKey,
  ScannerPlatformFramePartCount,
  ScannerPlatformFramePartKey,
  ScannerPlatformLayoutCell,
  ScannerPlatformPanelKey,
  ScannerPlatformPartCount,
  ScannerPlatformPlan,
  ScannerPlatformPrintedPart,
} from "@/lib/interfaces/build";

export function scannerPlatformBoardPanels(
  boardType: BoardType,
  mountType: Esp32MountType,
): ScannerPlatformBoardPanel[] {
  if (isPiBoard(boardType)) return SCANNER_PLATFORM_BOARD_PANELS.pi;
  if (boardType === "uno_r4") return SCANNER_PLATFORM_BOARD_PANELS.arduino;
  return mountType === "breakout"
    ? SCANNER_PLATFORM_BOARD_PANELS.esp32Breakout
    : SCANNER_PLATFORM_BOARD_PANELS.esp32;
}

const MAX_FEEDER_OVERHANG_MM = 2 * SCANNER_PLATFORM_MAX_FEEDER_OVERHANG_PER_SIDE_MM;

function panelsToCover(measuredMm: number, panelMm: number) {
  const platformMm = measuredMm - MAX_FEEDER_OVERHANG_MM;
  return Math.max(
    SCANNER_PLATFORM_MIN_PANELS_PER_SIDE,
    Math.ceil((platformMm - SCANNER_PLATFORM_ROUNDING_TOLERANCE_MM) / panelMm),
  );
}

function nextOddCount(count: number) {
  return count % 2 === 0 ? count + 1 : count;
}

export function planScannerPlatform(
  widthMm: number,
  lengthMm: number,
  boardPanel: ScannerPlatformBoardPanel,
): ScannerPlatformPlan {
  const panelsAcrossWidth = nextOddCount(
    panelsToCover(widthMm, SCANNER_PLATFORM_PANEL_WIDTH_MM),
  );
  const neededAlongLength = panelsToCover(
    lengthMm,
    SCANNER_PLATFORM_PANEL_LENGTH_MM,
  );
  const minimumWithBoardSlot = SCANNER_PLATFORM_MIN_PANELS_PER_SIDE + 1;
  const panelsAlongLength =
    boardPanel.replaces === "sideEdge"
      ? Math.max(neededAlongLength, minimumWithBoardSlot)
      : neededAlongLength;

  const fullGridCounts: Record<ScannerPlatformPanelKey, number> = {
    sorterJoinCornerSideOne: SCANNER_PLATFORM_BASE_CORNER_PANELS_PER_PART,
    sorterJoinCornerSideTwo: SCANNER_PLATFORM_BASE_CORNER_PANELS_PER_PART,
    cornerA: SCANNER_PLATFORM_BASE_CORNER_PANELS_PER_PART,
    cornerB: SCANNER_PLATFORM_BASE_CORNER_PANELS_PER_PART,
    endEdge: panelsAcrossWidth - 2,
    sideEdge: 2 * (panelsAlongLength - 2),
    interior: (panelsAlongLength - 1) * (panelsAcrossWidth - 2),
  };
  const baseCounts = {
    ...fullGridCounts,
    [boardPanel.replaces]: fullGridCounts[boardPanel.replaces] - 1,
  };
  const deckCounts: Record<ScannerPlatformDeckPanelKey, number> = {
    cornerA: SCANNER_PLATFORM_CORNER_PANELS_PER_PART,
    cornerB: SCANNER_PLATFORM_CORNER_PANELS_PER_PART,
    endEdge: 2 * (panelsAcrossWidth - 2),
    sideEdge: 2 * (panelsAlongLength - 2),
    interior: (panelsAlongLength - 2) * (panelsAcrossWidth - 2),
  };

  return {
    panelsAlongLength,
    panelsAcrossWidth,
    maxFeederLengthMm:
      panelsAlongLength * SCANNER_PLATFORM_PANEL_LENGTH_MM +
      MAX_FEEDER_OVERHANG_MM,
    maxFeederWidthMm:
      panelsAcrossWidth * SCANNER_PLATFORM_PANEL_WIDTH_MM +
      MAX_FEEDER_OVERHANG_MM,
    grewForBoardPanel: panelsAlongLength !== neededAlongLength,
    totalPanels: panelsAlongLength * panelsAcrossWidth,
    baseParts: [
      ...partCounts(SCANNER_PLATFORM_PANEL_KEYS, SCANNER_PLATFORM_PANELS, baseCounts),
      {
        key: "board",
        partName: boardPanel.partName,
        plate: boardPanel.plate,
        count: 1,
      },
    ],
    frameParts: frameParts(panelsAcrossWidth, panelsAlongLength),
    shelfParts: partCounts(
      SCANNER_PLATFORM_DECK_PANEL_KEYS,
      SCANNER_PLATFORM_SHELF_PANELS,
      deckCounts,
    ),
  };
}

export function isScannerPlatformPanelPart(
  part: ScannerPlatformPartCount | ScannerPlatformFramePartCount,
): part is ScannerPlatformPartCount {
  return part.key in SCANNER_PLATFORM_PART_CELL_CLASSES;
}

function middlePieces(panelsBetweenEnds: number) {
  return {
    twoPanelPieces: Math.floor(panelsBetweenEnds / 2),
    onePanelPieces: panelsBetweenEnds % 2,
  };
}

function frameParts(
  panelsAcrossWidth: number,
  panelsAlongLength: number,
): ScannerPlatformFramePartCount[] {
  const girderMiddles = middlePieces(
    panelsAcrossWidth - SCANNER_PLATFORM_PANELS_SPANNED_BY_FRAME_ENDS,
  );
  const joistIsOnePiece =
    panelsAlongLength === SCANNER_PLATFORM_PANELS_SPANNED_BY_SHORT_JOIST;
  const joistRuns = panelsAcrossWidth + 1;
  const joistEnds = joistIsOnePiece ? 0 : joistRuns;
  const joistMiddles = middlePieces(
    Math.max(
      0,
      panelsAlongLength - SCANNER_PLATFORM_PANELS_SPANNED_BY_FRAME_ENDS,
    ),
  );
  const counts: Record<ScannerPlatformFramePartKey, number> = {
    tower: SCANNER_PLATFORM_TOWER_COUNT,
    girderEndTab: SCANNER_PLATFORM_GIRDER_RUNS,
    girderEndSlot: SCANNER_PLATFORM_GIRDER_RUNS,
    girderMiddleTwoRows:
      SCANNER_PLATFORM_GIRDER_RUNS * girderMiddles.twoPanelPieces,
    girderMiddleOneRow:
      SCANNER_PLATFORM_GIRDER_RUNS * girderMiddles.onePanelPieces,
    shortJoistTwoPanels: joistIsOnePiece
      ? joistRuns
      : 0,
    joistEndTab: joistEnds,
    joistEndSlot: joistEnds,
    joistMiddleTwoPanels:
      joistRuns * joistMiddles.twoPanelPieces,
    joistMiddleOnePanel:
      joistRuns * joistMiddles.onePanelPieces,
  };
  return SCANNER_PLATFORM_FRAME_PART_KEYS.map((key) => ({
    key,
    ...SCANNER_PLATFORM_FRAME_PARTS[key],
    count: counts[key],
  })).filter((part) => part.count > 0);
}

function partCounts<PanelKey extends ScannerPlatformPanelKey>(
  keys: PanelKey[],
  printedParts: Record<PanelKey, ScannerPlatformPrintedPart>,
  counts: Record<PanelKey, number>,
): ScannerPlatformPartCount[] {
  return keys.map((key) => ({
    key,
    ...printedParts[key],
    count: counts[key],
  })).filter((part) => part.count > 0);
}

function regularPanelAt(
  row: number,
  column: number,
  rows: number,
  columns: number,
  isDeck: boolean,
): ScannerPlatformLayoutCell {
  const isFarEnd = row === 0;
  const isSorterEnd = row === rows - 1;
  const isSideOne = column === 0;
  const isSideTwo = column === columns - 1;
  if (!isDeck && isSorterEnd && isSideOne)
    return { key: "sorterJoinCornerSideOne", isTurned: false };
  if (!isDeck && isSorterEnd && isSideTwo)
    return { key: "sorterJoinCornerSideTwo", isTurned: false };
  if (isSorterEnd && isSideOne) return { key: "cornerA", isTurned: false };
  if (isFarEnd && isSideTwo) return { key: "cornerA", isTurned: true };
  if (isFarEnd && isSideOne) return { key: "cornerB", isTurned: false };
  if (isSorterEnd && isSideTwo) return { key: "cornerB", isTurned: true };
  if (isFarEnd) return { key: "endEdge", isTurned: false };
  if (isSorterEnd && isDeck)
    return { key: "endEdge", isTurned: true };
  if (isSideOne) return { key: "sideEdge", isTurned: false };
  if (isSideTwo) return { key: "sideEdge", isTurned: true };
  return { key: "interior", isTurned: false };
}

function boardPanelSpot(
  position: ScannerPlatformBoardPanel["position"],
  rows: number,
  columns: number,
) {
  const middleColumn = Math.floor(columns / 2);
  const middleSideRow = Math.floor(rows / 2);
  if (position === "farEndEdge") return { row: 0, column: middleColumn };
  if (position === "sorterEndEdge")
    return { row: rows - 1, column: middleColumn };
  if (position === "interior")
    return { row: Math.max(1, rows - 2), column: middleColumn };
  if (position === "farEndCornerSideOne") return { row: 0, column: 0 };
  if (position === "farEndCornerSideTwo") return { row: 0, column: columns - 1 };
  if (position === "sideOneEdge") return { row: middleSideRow, column: 0 };
  return { row: middleSideRow, column: columns - 1 };
}

export function layoutScannerPlatform(
  plan: ScannerPlatformPlan,
  boardPanel: ScannerPlatformBoardPanel,
): ScannerPlatformLayoutCell[][] {
  const rows = plan.panelsAlongLength;
  const columns = plan.panelsAcrossWidth;
  const boardSpot = boardPanelSpot(boardPanel.position, rows, columns);
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) =>
      row === boardSpot.row && column === boardSpot.column
        ? { key: "board", isTurned: false }
        : regularPanelAt(row, column, rows, columns, false),
    ),
  );
}

export function layoutScannerDeck(
  plan: ScannerPlatformPlan,
): ScannerPlatformLayoutCell[][] {
  const rows = plan.panelsAlongLength;
  const columns = plan.panelsAcrossWidth;
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) =>
      regularPanelAt(row, column, rows, columns, true),
    ),
  );
}
