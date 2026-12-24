import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pickConsensus,
  type PlayingCardWithDistance,
  pickBetterOrientation,
  resolveScanBin,
  parseScanRouteReason,
  resolveCorrectedScanBin,
  binNumberWhileInBin,
  canCorrectionChangeBin,
  releasedPickListNameAfterCorrection,
  needsTextSearch,
  type BinConfig,
  type BinSet,
  type ScanRoutingContext,
  routeForBin,
  consensusAttemptLimit,
  consensusMissReason,
} from "@magic-vault/shared";

function bin(binNumber: number, extra: Partial<BinConfig> = {}): BinConfig {
  return {
    guid: `bin-${binNumber}`,
    binNumber,
    rules: { id: `rules-${binNumber}`, combinator: "and", conditions: [] },
    ...extra,
  };
}
function preset(bins: BinConfig[], extra: Partial<BinSet> = {}): BinSet {
  return {
    guid: "preset",
    name: "Preset",
    isActive: true,
    bins,
    game: null,
    autoAssignField: null,
    scanOnly: false,
    scanOnlyBin: null,
    isRepackMode: false,
    repackSlots: [],
    repackUniqueBy: null,
    repackSiftRules: null,
    repackMultiplePacks: false,
    repackAllowedDuplicates: 0,
    isAlphabetMode: false,
    alphabetPass: 1,
    alphabetPrefix: "",
    alphabetIgnoredWords: [],
    isChaosMode: false,
    chaosBinSize: null,
    skipSaving: false,
    isResortMode: false,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...extra,
  };
}
function context(bins: BinConfig[], options: Partial<BinSet> = {}): ScanRoutingContext {
  return {
    binSet: preset(bins, options),
    configs: bins,
    fieldDefinitions: [],
    binContents: [],
    countCardsInBin: () => 0,
    isBinFull: () => false,
    binRoom: () => Infinity,
    createRuleId: () => "new-rule",
  };
}

test("orientation chooses a usable match before distance, retaining upright on a tie", () => {
  const upright = { data: [{ distance: 0.3 }], nearestDistance: 0.3 };
  const rotated = { data: [], nearestDistance: 0.1 };
  assert.equal(pickBetterOrientation({ result: upright }, { result: rotated }).result, upright);
  assert.equal(pickBetterOrientation({ result: upright }, { result: { ...upright } }).result, upright);
  assert.equal(needsTextSearch({ diagnostics: { reason: "ambiguous" } }), true);
});

test("consensus counts same-name printings across misses and selects the closest vote", () => {
  const vote = (id: string, name: string, distance: number) => ({
    card: { id, name, distance } as PlayingCardWithDistance,
  });
  const first = vote("printing-1", "A", 0.4);
  const best = vote("printing-2", "A", 0.2);
  assert.equal(pickConsensus([first, { card: null }, best], 2), best);
  assert.equal(pickConsensus([first, vote("other", "B", 0.1)], 2), null);
  assert.equal(pickConsensus([first, vote("distant", "A", 0.71)], 2), null);
  const boundary = vote("boundary", "A", 0.7);
  assert.equal(pickConsensus([first, boundary], 2), first);
});

test("matching retains upstream orientation, OCR and retry boundaries", () => {
  const empty = { data: [], nearestDistance: null };
  const matched = { data: [{ distance: 0.4 }], nearestDistance: 0.4 };
  assert.equal(pickBetterOrientation({ result: empty }, { result: matched }).result, matched);
  assert.equal(
    pickBetterOrientation({ result: matched }, { result: { ...matched, nearestDistance: 0.3 } }).result.nearestDistance,
    0.3,
  );
  assert.equal(
    needsTextSearch({ data: [{ distance: 0.1 }, { distance: 0.14 }] }),
    true,
  );
  assert.equal(
    needsTextSearch({ data: [{ distance: 0.1 }, { distance: 0.17 }] }),
    false,
  );
  assert.equal(needsTextSearch(empty), false);
  assert.equal(consensusAttemptLimit(3), 6);
  assert.equal(consensusMissReason(true, "ambiguous"), "no_consensus");
  assert.equal(consensusMissReason(false, "ambiguous"), "ambiguous");

});

test("Pi routing uses the shared pick-list decision before normal rules", () => {
  const bins = [bin(1), bin(2, { pickList: {
    mode: "until_found", entries: [{ name: "Bolt", quantity: 1, found: 0 }],
  }}), bin(3, { isCatchAll: true })];
  const decision = resolveScanBin({ name: "Bolt" }, context(bins));
  assert.equal(decision.action, "route");
  if (decision.action !== "route") return;
  assert.equal(decision.bin?.binNumber, 2);
  assert.equal(decision.pickListMatch?.entry.name, "Bolt");
  assert.equal(decision.autoAssignTarget, null);
});

test("Pi scan-only routing preserves the target and pauses for a full bin", () => {
  const bins = [bin(1), bin(2), bin(3, { isCatchAll: true })];
  const ctx = context(bins, { scanOnly: true, scanOnlyBin: 2 });
  assert.equal(resolveScanBin({ name: "Card" }, ctx).bin?.binNumber, 2);
  ctx.isBinFull = () => true;
  const decision = resolveScanBin({ name: "Card" }, ctx);
  assert.equal(decision.action, "pause");
  if (decision.action === "pause") assert.equal(decision.reason, "bin-full");
});

test("Pi chaos routing resumes into the emptied bin", () => {
  const bins = [bin(1), bin(2), bin(3, { isCatchAll: true })];
  const ctx = context(bins, { isChaosMode: true });
  ctx.isBinFull = () => true;
  const held = resolveScanBin({ name: "Card" }, ctx);
  assert.equal(held.action, "pause");
  if (held.action === "pause") assert.equal(held.reason, "all-chaos-bins-full");
  ctx.isBinFull = (number) => number !== 2;
  const resumed = resolveScanBin({ name: "Card" }, ctx);
  assert.equal(resumed.action, "route");
  assert.equal(resumed.bin?.binNumber, 2);
});

test("unmapped bins fall through the final module's bottom paddle", () => {
  const routes = [
    { binNumber: 1, module: 1, direction: "left" as const },
    { binNumber: 10, module: 5, direction: "right" as const },
  ];
  assert.equal(routeForBin(1, routes), routes[0]);
  assert.deepEqual(routeForBin(11, routes), {
    binNumber: 11,
    module: 5,
    direction: "bottom",
  });
  assert.deepEqual(routeForBin(1, []), {
    binNumber: 1,
    module: 1,
    direction: "bottom",
  });
});

test("a corrected card goes to its pick list bin and releases the old entry", () => {
  const pickList = (name: string) => ({
    mode: "until_found" as const,
    entries: [{ name, quantity: 1, found: 0 }],
  });
  const bins = [
    bin(1, { pickList: pickList("Shock") }),
    bin(2, { pickList: pickList("Bolt") }),
    bin(3, { isCatchAll: true }),
  ];
  const ctx = context(bins);
  const moved = resolveCorrectedScanBin({ name: "Bolt" }, 1, ctx);
  assert.equal(moved.bin?.binNumber, 2);
  assert.equal(moved.pickListName, "Bolt");
  assert.equal(moved.autoAssignTarget, null);
  assert.equal(releasedPickListNameAfterCorrection("Shock", 1, moved, bins), "Shock");

  const stays = resolveCorrectedScanBin({ name: "Bolt" }, 2, ctx);
  assert.equal(stays.bin?.binNumber, 2);
  assert.equal(stays.pickListName, undefined);
  assert.equal(releasedPickListNameAfterCorrection("Bolt", 2, stays, bins), undefined);
});

test("correcting a chaos-sorted card never changes its bin", () => {
  const chaosPreset = preset([], { isChaosMode: true });
  const rulesPreset = preset([]);
  assert.equal(canCorrectionChangeBin({ binNumber: 2 }, chaosPreset), false);
  assert.equal(canCorrectionChangeBin({}, chaosPreset), false);
  assert.equal(canCorrectionChangeBin({ binNumber: 2, routeReason: { kind: "chaos" } }, rulesPreset), false);
  assert.equal(canCorrectionChangeBin({ binNumber: 2, routeReason: { kind: "rule" } }, rulesPreset), true);
});

test("a card taken out of its bin has no bin and no bin correction", () => {
  const storageLocation = { guid: "box", name: "Box", position: 1 };
  assert.equal(binNumberWhileInBin({ binNumber: 2 }), 2);
  for (const placement of [{ binNumber: 2, isBinEmptied: true }, { binNumber: 2, storageLocation }]) {
    assert.equal(binNumberWhileInBin(placement), undefined);
    assert.equal(canCorrectionChangeBin(placement, preset([])), false);
  }
});

test("a corrected card with a new auto-assign value claims the next open bin", () => {
  const bins = [bin(1), bin(2), bin(3, { isCatchAll: true })];
  const fieldDefinitions = [{ field: "name", label: "Name", type: "string" as const, path: "name", operators: [] }];
  const ctx = { ...context(bins, { autoAssignField: "name" }), fieldDefinitions };
  const target = resolveCorrectedScanBin({ name: "Bolt" }, 3, ctx);
  assert.equal(target.autoAssignTarget?.binNumber, 1);
  assert.equal(target.bin?.binNumber, 1);
  assert.equal(target.bin?.rules.conditions.length, 1);
  assert.equal(
    resolveCorrectedScanBin({ name: "Bolt" }, 3, {
      ...context(bins, { autoAssignField: "name", isRepackMode: true }),
      fieldDefinitions,
    }).autoAssignTarget,
    null,
  );
});

test("routing records why each card went to its bin", () => {
  const colorRules = (color: string) => ({
    id: color,
    combinator: "and" as const,
    conditions: [{ id: color, field: "color", operator: "contains_any", value: [color] }],
  });
  const bins = [
    bin(1, { rules: colorRules("W"), maxCopies: 1 }),
    bin(2, { rules: colorRules("U"), overflowBin: 3 }),
    bin(3),
    bin(4, { isCatchAll: true }),
  ];
  const angel = { id: "angel", name: "Angel", colors: ["W"] };
  const ctx: ScanRoutingContext = {
    ...context(bins),
    fieldDefinitions: [{ field: "color", label: "Color", type: "set", path: "colors", operators: [] }],
  };
  const reasonFor = (card: { id: string; name: string; colors: string[] }) => {
    const decision = resolveScanBin(card, ctx);
    assert.equal(decision.action, "route");
    return decision.action === "route" ? { bin: decision.bin?.binNumber, reason: decision.routeReason } : null;
  };

  assert.deepEqual(reasonFor(angel), { bin: 1, reason: { kind: "rule" } });
  assert.deepEqual(reasonFor({ id: "elf", name: "Elf", colors: ["G"] }), { bin: 4, reason: { kind: "noRuleMatched" } });

  ctx.binContents = [{ binNumber: 1, scannedAt: 1, card: angel }];
  assert.deepEqual(reasonFor(angel), { bin: 4, reason: { kind: "copyLimit", fromBinNumber: 1 } });

  ctx.isBinFull = (binNumber) => binNumber === 2;
  assert.deepEqual(reasonFor({ id: "drake", name: "Drake", colors: ["U"] }), {
    bin: 3,
    reason: { kind: "overflowFull", fromBinNumber: 2 },
  });
});

test("stored route reasons are validated before saving", () => {
  assert.deepEqual(parseScanRouteReason({ kind: "copyLimit", fromBinNumber: 2 }), { kind: "copyLimit", fromBinNumber: 2 });
  assert.equal(parseScanRouteReason({ kind: "copyLimit" }), null);
  assert.equal(parseScanRouteReason({ kind: "rule", extra: true }), null);
  assert.equal(parseScanRouteReason({ kind: "unknown" }), null);
  assert.equal(parseScanRouteReason("rule"), null);
});
