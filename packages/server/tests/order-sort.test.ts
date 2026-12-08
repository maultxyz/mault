import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fillOrderSortLineGames,
  getOrderSortPass,
  getOrderSortProgress,
  nextOrderSortSiblingPath,
  orderSortNameKey,
  orderSortNumberKey,
  orderSortSections,
  parseOrderSortCsv,
  resolveOrderSortCard,
  resolveScanBin,
  scanCompletionPauseReason,
  splitOrderSortRange,
  type BinConfig,
  type BinSet,
  type OrderSortLine,
  type ScanRoutingBinContent,
  type ScanRoutingContext,
} from "@magic-vault/shared";

const RI_CSV = [
  "Reimbursement Invoices MUST be shipped in the order listed on the RI Packing Slip",
  "Card Name,Set Name,Rarity,Number,Color,Condition,Quantity",
  '"Alpha Card (Borderless)","Set One","R","301","White","Near Mint","2"',
  '"Beta Card","Set One","U","12","Blue","Near Mint","1"',
  '"Swamp (0281)","Set One","L","281","Colorless","Near Mint","1"',
  '"Swamp (0282)","Set One","L","282","Colorless","Near Mint","1"',
  '"Gamma Card","Set Two","C","7","Red","Near Mint","3"',
  '"Delta Card // Delta Back","Set Two","M","8","Green","Near Mint","1"',
  '"Epsilon Card","Set Two","C","9","Red","Lightly Played","1"',
  '"Popplio - 23/25","Promo Set","Promo","023/025","","Near Mint Holofoil","1"',
].join("\n");

function bins(sortingBinCount: number): BinConfig[] {
  return [
    ...Array.from({ length: sortingBinCount }, (_, index) => ({
      guid: `bin-${index + 1}`,
      binNumber: index + 1,
      rules: { id: `rules-${index + 1}`, combinator: "and" as const, conditions: [] },
    })),
    {
      guid: "catch-all",
      binNumber: sortingBinCount + 1,
      rules: { id: "rules-catch-all", combinator: "and", conditions: [] },
      isCatchAll: true,
    },
  ];
}

function parsedLines(): OrderSortLine[] {
  const parsed = parseOrderSortCsv(RI_CSV);
  assert.ok(parsed.success);
  return fillOrderSortLineGames(parsed.lines, (setName) =>
    setName === "Promo Set" ? "pokemon" : setName === "Set One" ? "mtg" : null,
  );
}

function orderSortSet(overrides: Partial<BinSet> = {}): BinSet {
  return {
    game: { guid: "game", key: "mtg", name: "Magic" },
    isOrderSortMode: true,
    orderSort: { fileName: "ri.csv", importedAt: "2026-12-08T00:00:00.000Z", lines: parsedLines() },
    orderSortConditions: ["Near Mint"],
    orderSortPath: [],
    orderSortStepStartedAt: 100,
    ...overrides,
  } as BinSet;
}

function card(name: string, collectorNumber = "", setName = "") {
  return { name, collectorNumber, setName };
}

function routingContext(binSet: BinSet, configs: BinConfig[], binContents: ScanRoutingBinContent[] = []): ScanRoutingContext {
  return {
    binSet,
    configs,
    fieldDefinitions: [],
    binContents,
    countCardsInBin: () => 0,
    isBinFull: () => false,
    binRoom: () => Number.POSITIVE_INFINITY,
    createRuleId: () => "rule",
  };
}

test("parses a TCGplayer RI CSV after its notice line", () => {
  const parsed = parseOrderSortCsv(RI_CSV);
  assert.ok(parsed.success);
  assert.equal(parsed.lines.length, 8);
  assert.deepEqual(parsed.lines[0], {
    position: 1,
    name: "Alpha Card (Borderless)",
    setName: "Set One",
    number: "301",
    rarity: "R",
    condition: "Near Mint",
    quantity: 2,
  });
  assert.deepEqual(parseOrderSortCsv("Name,Qty\nx,1"), { success: false, error: "missingHeaders" });
});

test("fills unknown set games from neighbouring lines and groups sections by game", () => {
  const lines = parsedLines();
  assert.equal(lines.find((line) => line.setName === "Set Two")?.gameKey, "mtg");
  assert.deepEqual(orderSortSections(orderSortSet()), [
    { condition: "Near Mint", lineCount: 6, cardCount: 9 },
    { condition: "Lightly Played", lineCount: 1, cardCount: 1 },
  ]);
});

test("normalizes TCGplayer names and numbers for matching", () => {
  assert.equal(orderSortNameKey("Swamp (0281)"), orderSortNameKey("Swamp"));
  assert.equal(orderSortNameKey("Popplio - 23/25"), orderSortNameKey("Popplio"));
  assert.equal(orderSortNameKey("Delta Card // Delta Back"), orderSortNameKey("Delta Card"));
  assert.equal(orderSortNumberKey("023/025"), "23");
});

test("splits the section evenly by card count without splitting a line", () => {
  const lines = parsedLines().filter((line) => line.condition === "Near Mint");
  const groups = splitOrderSortRange(lines, { first: 0, last: lines.length - 1 }, 3);
  assert.deepEqual(groups, [
    { first: 0, last: 1 },
    { first: 2, last: 3 },
    { first: 4, last: 5 },
  ]);
  const pass = getOrderSortPass(orderSortSet(), bins(3));
  assert.ok(pass);
  assert.deepEqual(
    pass.groups.map((group) => [group.binNumber, group.firstPosition, group.lastPosition, group.cardCount]),
    [
      [1, 1, 2, 3],
      [2, 3, 4, 2],
      [3, 5, 6, 4],
    ],
  );
});

test("refeeding a bin narrows the pass to that pile", () => {
  const pass = getOrderSortPass(orderSortSet({ orderSortPath: [2] }), bins(3));
  assert.ok(pass);
  assert.deepEqual(pass.path, [2]);
  assert.equal(pass.firstPosition, 5);
  assert.equal(pass.lastPosition, 6);
  assert.deepEqual(
    pass.groups.map((group) => [group.binNumber, group.firstPosition]),
    [
      [1, 5],
      [2, 6],
    ],
  );
  assert.equal(nextOrderSortSiblingPath(pass), null);
  const first = getOrderSortPass(orderSortSet({ orderSortPath: [0] }), bins(3));
  assert.ok(first);
  assert.deepEqual(nextOrderSortSiblingPath(first), [1]);
});

test("routes each card to the bin holding its RI line", () => {
  const set = orderSortSet();
  const configs = bins(3);
  assert.deepEqual(
    resolveOrderSortCard(card("Gamma Card", "7"), set, configs, []),
    { kind: "line", line: set.orderSort!.lines[4], binNumber: 3 },
  );
  const swamp = resolveOrderSortCard(card("Swamp", "282"), set, configs, []);
  assert.equal(swamp?.kind === "line" && swamp.line.position, 4);
  const decision = resolveScanBin(card("Beta Card", "12"), routingContext(set, configs));
  assert.equal(decision.action === "route" && decision.bin?.binNumber, 1);
  assert.equal(decision.action === "route" && decision.routeReason?.kind, "orderSort");
});

test("sends unexpected and extra copies to the catch-all and pauses", () => {
  const set = orderSortSet();
  const configs = bins(3);
  const notOnList = resolveScanBin(card("Omega Card"), routingContext(set, configs));
  assert.equal(notOnList.action === "route" && notOnList.bin?.binNumber, 4);
  assert.equal(notOnList.action === "route" && notOnList.routeReason?.kind, "orderSortNotOnList");
  const scanned = [{ binNumber: 2, scannedAt: 200, card: card("Beta Card", "12") }];
  const extra = resolveScanBin(card("Beta Card", "12"), routingContext(set, configs, scanned));
  assert.equal(extra.action === "route" && extra.routeReason?.kind, "orderSortAllCopiesScanned");
  const plan = {
    ...extra,
    kind: "matched",
    record: { binNumber: 4 },
  } as unknown as Parameters<typeof scanCompletionPauseReason>[0];
  assert.equal(scanCompletionPauseReason(plan, routingContext(set, configs)), "order-sort-all-copies-scanned");
});

test("tracks what is still missing in this pass only", () => {
  const set = orderSortSet();
  const configs = bins(3);
  const contents = [
    { binNumber: 1, scannedAt: 50, card: card("Beta Card", "12") },
    { binNumber: 1, scannedAt: 150, card: card("Alpha Card", "301") },
    { binNumber: 3, scannedAt: 160, card: card("Gamma Card", "7") },
  ];
  const progress = getOrderSortProgress(set, configs, contents);
  assert.ok(progress);
  assert.equal(progress.scannedCount, 2);
  assert.equal(progress.expectedCount, 9);
  assert.equal(progress.missingCount, 7);
  assert.deepEqual(
    progress.missingLines.map((entry) => [entry.line.position, entry.missing]),
    [
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [5, 2],
      [6, 1],
    ],
  );
});
