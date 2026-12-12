import assert from "node:assert/strict";
import { test } from "node:test";
import {
  areAllRepackPacksComplete,
  binFillDisplayCapacity,
  buildFieldDefinition,
  evaluateCondition,
  countCopiesInBin,
  evaluateCardBin,
  evaluateRepackBin,
  findLowMatchCatchAll,
  getRepackBinCards,
  getCardValue,
  isOverflowTarget,
  matchesCatchAllRules,
  REPACK_UNIQUE_BY_NAME,
  REPACK_UNIQUE_BY_PRINTING,
  SCAN_RULE_COLLECTOR_NUMBER_FIELD,
  SCAN_RULE_LANGUAGE_FIELD,
  sortOverrideBins,
  toRuleCard,
  type BinCondition,
  type BinConfig,
  type BinRuleGroup,
  type ConditionOperator,
  type FieldMeta,
  type RepackSlot,
  withCardLanguageRuleField,
  withCollectorNumberRuleFieldWhenReleased,
  withScanRuleFields,
  withStoredMissingCountsAsZero,
  withStoredRuleFieldDeprecation,
  withoutRuleFieldDeprecation,
  offeredRuleFields,
  ruleBuilderFields,
  createDefaultRuleCondition,
} from "@magic-vault/shared";

const fields: FieldMeta[] = [
  { field: "color", label: "Color", type: "set", path: "colors", operators: [] },
  { field: "price", label: "Price", type: "numeric", path: "prices.usd", operators: [] },
];

function bin(
  binNumber: number,
  conditions: BinRuleGroup["conditions"],
  options: Partial<BinConfig> = {},
): BinConfig {
  return {
    guid: `bin-${binNumber}`,
    binNumber,
    rules: { id: `rules-${binNumber}`, combinator: "and", conditions },
    ...options,
  };
}

const colors = ["W", "U", "B", "R", "G"].map((color, index) =>
  bin(index + 1, [{ id: color, field: "color", operator: "contains_any", value: [color] }]),
);
const priceBin = bin(6, [{ id: "price", field: "price", operator: "gte", value: 1 }], {
  isOverride: true,
});
const catchAll = bin(7, [], { isCatchAll: true });
const configs = [...colors, priceBin, catchAll];

test("list operators treat a single card value as a one-item list, ignoring case", () => {
  const rarityFields: FieldMeta[] = [
    { field: "rarity", label: "Rarity", type: "set", path: "rarity", operators: [] },
    { field: "types", label: "Types", type: "enum", path: "types", operators: [] },
  ];
  const rare = { rarity: "Rare", types: ["Fire", "Water"] };
  const check = (field: string, operator: ConditionOperator, value: string[]) =>
    evaluateCondition(rare, { id: "c", field, operator, value }, rarityFields);

  assert.equal(check("rarity", "contains_any", ["EPIC RARE", "RARE"]), true);
  assert.equal(check("rarity", "contains_all", ["RARE"]), true);
  assert.equal(check("rarity", "contains_none", ["RARE"]), false);
  assert.equal(check("rarity", "contains_none", ["COMMON"]), true);
  assert.equal(check("rarity", "equals", ["RARE"]), true);
  assert.equal(check("rarity", "in", ["rare"]), true);
  assert.equal(check("types", "in", ["water"]), true);
  assert.equal(check("types", "not_in", ["water"]), false);
  assert.equal(check("types", "not_in", ["grass"]), true);
});

test("$1+ cards override every WUBRG bin, including the exact threshold", () => {
  for (const color of ["W", "U", "B", "R", "G"]) {
    for (const price of ["1.00", "2.50"]) {
      assert.equal(evaluateCardBin({ raw: { colors: [color], prices: { usd: price } } }, configs, fields), priceBin);
    }
  }
});

test("cheap and missing-price cards retain their color assignment", () => {
  for (const price of ["0.99", null, undefined, "unknown"]) {
    assert.equal(evaluateCardBin({ colors: ["U"], prices: { usd: price } }, configs, fields), colors[1]);
  }
});

test("a missing number counts as 0 only on fields marked missingCountsAsZero", () => {
  const trainer = { name: "Professor's Research" };
  const hpCheck = (missingCountsAsZero: boolean | undefined, operator: ConditionOperator, value: number) =>
    evaluateCondition(
      trainer,
      { id: "c", field: "hp", operator, value },
      [buildFieldDefinition({ field: "hp", label: "HP", type: "numeric", path: "hp", missingCountsAsZero })],
    );

  assert.equal(hpCheck(true, "lt", 100), true);
  assert.equal(hpCheck(true, "lte", 0), true);
  assert.equal(hpCheck(true, "gte", 100), false);
  assert.equal(hpCheck(true, "gt", 0), false);
  assert.equal(hpCheck(false, "lt", 100), false);
  assert.equal(hpCheck(undefined, "lt", 100), false);
  assert.equal(evaluateCondition({ hp: 120 }, { id: "c", field: "hp", operator: "gte", value: 100 }, [
    buildFieldDefinition({ field: "hp", label: "HP", type: "numeric", path: "hp", missingCountsAsZero: true }),
  ]), true);
});

test("game edits keep the stored missingCountsAsZero when a client omits it or the flag is off", () => {
  const stored = [buildFieldDefinition({ field: "hp", label: "HP", type: "numeric", path: "hp", missingCountsAsZero: true })];
  const fromOldClient = [buildFieldDefinition({ field: "hit_points", label: "HP", type: "numeric", path: "hp" })];
  const turnedOff = [buildFieldDefinition({ field: "hp", label: "HP", type: "numeric", path: "hp", missingCountsAsZero: false })];
  const asText = [buildFieldDefinition({ field: "hp", label: "HP", type: "string", path: "hp" })];

  assert.equal(withStoredMissingCountsAsZero(fromOldClient, stored, { hp: "hit_points" }, true)[0].missingCountsAsZero, true);
  assert.equal(withStoredMissingCountsAsZero(turnedOff, stored, {}, true)[0].missingCountsAsZero, false);
  assert.equal(withStoredMissingCountsAsZero(turnedOff, stored, {}, false)[0].missingCountsAsZero, true);
  assert.equal(withStoredMissingCountsAsZero(stored, [], {}, false)[0].missingCountsAsZero, undefined);
  assert.equal("missingCountsAsZero" in withStoredMissingCountsAsZero(asText, stored, {}, true)[0], false);
});

test("game edits keep a deprecated field deprecated when a client omits it or the flag is off", () => {
  const stored = [buildFieldDefinition({ field: "price", label: "Price (USD)", type: "numeric", path: "prices.usd", isDeprecated: true })];
  const fromOldClient = [buildFieldDefinition({ field: "price_usd", label: "Price (USD)", type: "numeric", path: "prices.usd" })];
  const restored = [buildFieldDefinition({ field: "price", label: "Price (USD)", type: "numeric", path: "prices.usd", isDeprecated: false })];

  assert.equal(withStoredRuleFieldDeprecation(fromOldClient, stored, { price: "price_usd" }, true)[0].isDeprecated, true);
  assert.equal("isDeprecated" in withStoredRuleFieldDeprecation(restored, stored, {}, true)[0], false);
  assert.equal(withStoredRuleFieldDeprecation(restored, stored, {}, false)[0].isDeprecated, true);
  assert.equal("isDeprecated" in withStoredRuleFieldDeprecation(stored, [], {}, false)[0], false);
});

test("deprecated fields stay out of new rules but remain on conditions that use them", () => {
  const definitions = [
    buildFieldDefinition({ field: "price", label: "A price", type: "numeric", path: "prices.usd", isDeprecated: true }),
    buildFieldDefinition({ field: "hp", label: "HP", type: "numeric", path: "hp" }),
  ];
  const fieldKeys = (list: FieldMeta[]) => list.map((definition) => definition.field);
  const builderKeys = (current?: string) => {
    const { suggested, others } = ruleBuilderFields(definitions, current);
    return fieldKeys([...suggested, ...others]);
  };

  assert.deepEqual(fieldKeys(offeredRuleFields(definitions)), ["hp"]);
  assert.deepEqual(fieldKeys(offeredRuleFields(definitions, "price")), ["price", "hp"]);
  assert.deepEqual(builderKeys(), ["hp"]);
  assert.deepEqual(builderKeys("price"), ["price", "hp"]);
  assert.equal(createDefaultRuleCondition(definitions, () => "id")?.field, "hp");
  assert.deepEqual(fieldKeys(offeredRuleFields(withoutRuleFieldDeprecation(definitions))), ["price", "hp"]);
  assert.equal(
    evaluateCondition({ prices: { usd: 0.1 } }, { id: "c", field: "price", operator: "lt", value: 0.2 }, definitions),
    true,
  );
});

test("numeric rules compare ISO release dates by day, not by year", () => {
  const releaseFields: FieldMeta[] = [
    { field: "tcgRelease", label: "First TCG release", type: "numeric", path: "misc_info.0.tcg_date", operators: [] },
  ];
  const beforeCutoff = bin(1, [{ id: "before", field: "tcgRelease", operator: "lt", value: 20120901 }]);
  const fromCutoff = bin(2, [{ id: "from", field: "tcgRelease", operator: "gte", value: "2012-09-01" }]);
  const undated = bin(3, [], { isCatchAll: true });
  const releaseBins = [beforeCutoff, fromCutoff, undated];
  const cardReleasedOn = (tcgDate: string | undefined) => ({ raw: { misc_info: [tcgDate ? { tcg_date: tcgDate } : {}] } });

  assert.equal(getCardValue(cardReleasedOn("2012-08-31"), "tcgRelease", releaseFields), 20120831);
  assert.equal(evaluateCardBin(cardReleasedOn("2012-08-31"), releaseBins, releaseFields), beforeCutoff);
  assert.equal(evaluateCardBin(cardReleasedOn("2012-09-01"), releaseBins, releaseFields), fromCutoff);
  assert.equal(evaluateCardBin(cardReleasedOn("2012-11-15"), releaseBins, releaseFields), fromCutoff);
  assert.equal(evaluateCardBin(cardReleasedOn(undefined), releaseBins, releaseFields), undated);
  assert.equal(evaluateCardBin({ raw: {} }, releaseBins, releaseFields), undated);
});

test("legacy and disabled overrides preserve first-match behavior", () => {
  const card = { colors: ["W", "U"], prices: { usd: 2 } };
  for (const isOverride of [undefined, false]) {
    assert.equal(evaluateCardBin(card, [...colors, { ...priceBin, isOverride }, catchAll], fields), colors[0]);
  }
});

test("multiple matching overrides use configuration order without mutating it", () => {
  const earlierOverride = { ...colors[1], isOverride: true };
  const ordered = Object.freeze([colors[0], earlierOverride, priceBin, catchAll]);
  assert.equal(evaluateCardBin({ colors: ["W", "U"], prices: { usd: 2 } }, ordered as unknown as BinConfig[], fields), earlierOverride);
});

test("catch-all stays a fallback even if flagged as an override", () => {
  const fallback = { ...catchAll, isOverride: true };
  assert.equal(evaluateCardBin({ colors: ["W"] }, [fallback, ...colors], fields), colors[0]);
  assert.equal(evaluateCardBin({ colors: [] }, [fallback, ...colors], fields), fallback);
  assert.equal(evaluateCardBin({}, [], fields), undefined);
  assert.equal(evaluateCardBin({}, colors, fields), undefined);
});

test("priority 1 beats every other override level and configuration order", () => {
  const card = { colors: ["U"], prices: { usd: 2 } };
  const blueOverride = { ...colors[1], isOverride: true, overridePriority: 2 };
  const pricedFirst = { ...priceBin, overridePriority: 1 };
  assert.equal(evaluateCardBin(card, [colors[0], blueOverride, pricedFirst, catchAll], fields), pricedFirst);
  assert.equal(evaluateCardBin(card, [colors[0], blueOverride, priceBin, catchAll], fields), blueOverride);
  const blueUnranked = { ...blueOverride, overridePriority: null };
  assert.equal(evaluateCardBin(card, [colors[0], blueUnranked, priceBin, catchAll], fields), blueUnranked);
});

test("catch-all override rules pull matching cards away from other bins", () => {
  const colored = { ...catchAll, rules: { id: "colored", combinator: "and" as const, conditions: [{ id: "c", field: "color", operator: "is_not_null" as const, value: "" }] } };
  const configsWithRules = [...colors, priceBin, colored];
  assert.equal(evaluateCardBin({ colors: ["W"], prices: { usd: 0.1 } }, configsWithRules, fields), colored);
  assert.equal(evaluateCardBin({ colors: [], prices: { usd: 0.1 } }, configsWithRules, fields), colored);
  assert.equal(evaluateCardBin({ colors: ["W"], prices: { usd: 5 } }, configsWithRules, fields), priceBin);
  const coloredFirst = { ...colored, overridePriority: 1 };
  assert.equal(evaluateCardBin({ colors: ["W"], prices: { usd: 5 } }, [...colors, priceBin, coloredFirst], fields), coloredFirst);
  assert.equal(matchesCatchAllRules({ colors: ["W"] }, configsWithRules, fields), true);
  assert.equal(matchesCatchAllRules({ colors: ["W"] }, configs, fields), false);
});

test("sortOverrideBins orders by priority, lowest number first, unranked last", () => {
  const a = { ...colors[0], isOverride: true };
  const b = { ...colors[1], isOverride: true, overridePriority: 3 };
  const c = { ...colors[2], isOverride: true, overridePriority: 1 };
  const ruled = { ...catchAll, rules: colors[3].rules };
  assert.deepEqual(sortOverrideBins([a, b, colors[4], c, ruled]).map((x) => x.binNumber), [3, 2, 1, 7]);
  assert.deepEqual(sortOverrideBins([a, catchAll]).map((x) => x.binNumber), [1]);
});

test("the low-match threshold reads its own column", () => {
  const threshold = { ...catchAll, lowMatchPercent: 80 };
  assert.equal(findLowMatchCatchAll({ distance: 0.9 }, [threshold]), threshold);
  assert.equal(findLowMatchCatchAll({ distance: 0.1 }, [threshold]), undefined);
  assert.equal(findLowMatchCatchAll({ distance: 0.9 }, [catchAll]), undefined);
  assert.equal(findLowMatchCatchAll({}, [catchAll]), undefined);
});

test("overrides on the same priority send the card to the emptiest bin", () => {
  const card = { colors: ["W", "U"], prices: { usd: 2 } };
  const white = { ...colors[0], isOverride: true, overridePriority: 1 };
  const blue = { ...colors[1], isOverride: true, overridePriority: 1 };
  const counts = new Map([[1, 40], [2, 10]]);
  const fill = (b: BinConfig) => counts.get(b.binNumber) ?? 0;
  assert.equal(evaluateCardBin(card, [white, blue, catchAll], fields, undefined, fill), blue);
  assert.equal(evaluateCardBin(card, [white, blue, catchAll], fields), white);
  assert.deepEqual(sortOverrideBins([white, blue], fill).map((x) => x.binNumber), [2, 1]);
  const unranked = [{ ...white, overridePriority: null }, { ...blue, overridePriority: null }];
  assert.equal(evaluateCardBin(card, [...unranked, catchAll], fields, undefined, fill), unranked[0]);
});

test("empty overrides do not capture unmatched cards", () => {
  assert.equal(evaluateCardBin({}, [bin(1, [], { isOverride: true }), catchAll], fields), catchAll);
});

test("nested override rules must match before taking priority", () => {
  const nested = bin(6, [{
    id: "nested", combinator: "or", conditions: [
      { id: "price", field: "price", operator: "gte", value: 1 },
      { id: "color", field: "color", operator: "contains_any", value: ["G"] },
    ],
  }], { isOverride: true });
  assert.equal(evaluateCardBin({ colors: ["W", "G"] }, [...colors, nested], fields), nested);
  assert.equal(evaluateCardBin({ colors: ["W"] }, [...colors, nested], fields), colors[0]);
});

test("a bin at its copy limit passes the card to the next matching bin, then the catch-all", () => {
  const card = { id: "bolt-m10", colors: ["W", "U"] };
  const limited = { ...colors[0], maxCopies: 2 };
  const configsWithLimit = [limited, ...colors.slice(1), catchAll];
  const contents = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ binNumber: 1, scannedAt: 10 + i, card }));
  const copiesIn = (count: number) => (b: BinConfig) => countCopiesInBin(contents(count), b, card, fields);

  assert.equal(evaluateCardBin(card, configsWithLimit, fields, copiesIn(1)), limited);
  assert.equal(evaluateCardBin(card, configsWithLimit, fields, copiesIn(2)), colors[1]);
  assert.equal(evaluateCardBin({ ...card, colors: ["W"] }, configsWithLimit, fields, copiesIn(2)), catchAll);
});

test("copy limits count only the same printing since the bin was last emptied", () => {
  const limited = { ...colors[0], maxCopies: 1, lastEmptiedAt: 100 };
  const contents = [
    { binNumber: 1, scannedAt: 50, card: { id: "a" } },
    { binNumber: 1, scannedAt: 150, card: { id: "b" } },
  ];
  assert.equal(countCopiesInBin(contents, limited, { id: "a" }, fields), 0);
  assert.equal(countCopiesInBin(contents, limited, { id: "b" }, fields), 1);
  assert.equal(evaluateCardBin({ id: "a", colors: ["W"] }, [limited, catchAll], fields, (b) => countCopiesInBin(contents, b, { id: "a" }, fields)), limited);
  assert.equal(evaluateCardBin({ id: "b", colors: ["W"] }, [limited, catchAll], fields, (b) => countCopiesInBin(contents, b, { id: "b" }, fields)), catchAll);
});

test("copy limits can count by name or by a field instead of printing", () => {
  const contents = [
    { binNumber: 1, scannedAt: 10, card: { id: "bolt-m10", name: "Lightning Bolt", colors: ["R"] } },
    { binNumber: 1, scannedAt: 11, card: { id: "bolt-2x2", name: " lightning bolt", colors: ["R"] } },
  ];
  const byPrinting = { ...colors[0], maxCopies: 2, maxCopiesBy: REPACK_UNIQUE_BY_PRINTING };
  const byName = { ...colors[0], maxCopies: 2, maxCopiesBy: REPACK_UNIQUE_BY_NAME };
  const byColor = { ...colors[0], maxCopies: 2, maxCopiesBy: "color" };
  const reprint = { id: "bolt-sta", name: "Lightning Bolt", colors: ["R"] };
  assert.equal(countCopiesInBin(contents, byPrinting, reprint, fields), 0);
  assert.equal(countCopiesInBin(contents, byName, reprint, fields), 2);
  assert.equal(countCopiesInBin(contents, byColor, { id: "x", name: "Shock", colors: ["R"] }, fields), 2);
  assert.equal(countCopiesInBin(contents, { ...colors[0], maxCopies: 2 }, { id: "bolt-m10" }, fields), 1);
  assert.equal(countCopiesInBin(contents, byName, { id: "nameless" }, fields), 0);
});

test("a copy-limited override at its limit no longer takes priority", () => {
  const card = { id: "x", colors: ["U"], prices: { usd: 5 } };
  const limitedOverride = { ...priceBin, maxCopies: 1 };
  assert.equal(evaluateCardBin(card, [...colors, limitedOverride, catchAll], fields, () => 1), colors[1]);
  assert.equal(evaluateCardBin(card, [...colors, limitedOverride, catchAll], fields), limitedOverride);
});

test("a full override remains the destination so capacity checks can stop scanning", () => {
  const matched = evaluateCardBin({ colors: ["W"], prices: { usd: 2 } }, [...colors, priceBin, catchAll], fields);
  assert.equal(matched, priceBin);
});

const repackBins = [1, 2, 3].map((n) => bin(n, []));
const repackConfigs = [...repackBins, bin(4, [], { isCatchAll: true })];
const anySlot: RepackSlot = {
  id: "slot",
  rule: {
    id: "slot-rule",
    combinator: "and",
    conditions: [{ id: "any", field: "price", operator: "gte", value: 0 }],
  },
  targetCount: 10,
};
const siftRules: BinRuleGroup = {
  id: "sift",
  combinator: "and",
  conditions: [{ id: "value", field: "marketValueUsd", operator: "gte", value: 5 }],
};
const ruleFields = withScanRuleFields(fields, []);

function repack(card: object, rules: BinRuleGroup | null, isFoil = false) {
  return evaluateRepackBin(
    toRuleCard(card, { isFoil }),
    repackConfigs,
    ruleFields,
    { repackSlots: [anySlot], repackUniqueBy: null, repackSiftRules: rules },
    () => [],
  );
}

test("sift rules send matching cards to the first bin and keep it out of packs", () => {
  assert.equal(repack({ price: 5, prices: { usd: 5 } }, siftRules), repackBins[0]);
  assert.equal(repack({ price: 1, prices: { usd: 1 } }, siftRules), repackBins[1]);
  assert.equal(repack({ prices: { usd: 1 } }, siftRules), repackBins[1]);
});

test("sift market value uses the foil price for foil scans", () => {
  const card = { price: 1, priceFoil: 9, prices: { usd: 1 } };
  assert.equal(repack(card, siftRules, true), repackBins[0]);
  assert.equal(repack(card, siftRules, false), repackBins[1]);
});

test("without sift rules every bin builds packs", () => {
  assert.equal(repack({ price: 50, prices: { usd: 50 } }, null), repackBins[0]);
  assert.equal(
    repack({ price: 50, prices: { usd: 50 } }, { ...siftRules, conditions: [] }),
    repackBins[0],
  );
});

test("single-pack repack bins show the pack size as their fill capacity", () => {
  const set = { isRepackMode: true, repackSlots: [anySlot, anySlot], repackSiftRules: siftRules };
  assert.equal(binFillDisplayCapacity(null, set, repackConfigs, repackBins[1].binNumber), 20);
  assert.equal(binFillDisplayCapacity(12, set, repackConfigs, repackBins[1].binNumber), 12);
  assert.equal(binFillDisplayCapacity(null, set, repackConfigs, repackBins[0].binNumber), null);
  assert.equal(binFillDisplayCapacity(300, set, repackConfigs, repackConfigs[3].binNumber), 300);
  assert.equal(
    binFillDisplayCapacity(300, { ...set, repackMultiplePacks: true }, repackConfigs, repackBins[1].binNumber),
    300,
  );
  assert.equal(
    binFillDisplayCapacity(300, { ...set, isRepackMode: false }, repackConfigs, repackBins[1].binNumber),
    300,
  );
});

test("the sift bin skips disabled bins", () => {
  const configsWithDisabled = [
    { ...repackBins[0], isDisabled: true },
    ...repackBins.slice(1),
    repackConfigs[3],
  ];
  assert.equal(
    evaluateRepackBin(
      toRuleCard({ price: 9, prices: { usd: 9 } }, {}),
      configsWithDisabled,
      ruleFields,
      { repackSlots: [anySlot], repackUniqueBy: null, repackSiftRules: siftRules },
      () => [],
    ),
    configsWithDisabled[1],
  );
});

function repackPriority(
  priorities: Record<number, number>,
  fullBins: number[] = [],
  rules: BinRuleGroup | null = null,
) {
  const configs = repackConfigs.map((b) => ({
    ...b,
    repackPriority: priorities[b.binNumber] ?? null,
  }));
  return evaluateRepackBin(
    toRuleCard({ price: 1, prices: { usd: 1 } }, {}),
    configs,
    ruleFields,
    { repackSlots: [anySlot], repackUniqueBy: null, repackSiftRules: rules },
    (b) => (fullBins.includes(b.binNumber) ? fullPack : []),
  )?.binNumber;
}

test("repack priority: the priority 1 bin fills first", () => {
  assert.equal(repackPriority({ 3: 1 }), 3);
});

test("repack priority: lower numbers win and unranked bins come last in bin order", () => {
  const priorities = { 3: 2, 2: 1 };
  assert.equal(repackPriority(priorities), 2);
  assert.equal(repackPriority(priorities, [2]), 3);
  assert.equal(repackPriority(priorities, [2, 3]), 1);
});

test("repack priority: equal priorities fall back to bin order", () => {
  assert.equal(repackPriority({ 3: 1, 2: 1 }), 2);
});

test("repack priority: the sift bin is never a pack even with a priority", () => {
  assert.equal(repackPriority({ 1: 1 }, [], siftRules), 2);
});

const fullPack = Array.from({ length: 10 }, (_, i) => ({ id: `c${i}`, price: 1, prices: { usd: 1 } }));

function packsComplete(rules: BinRuleGroup | null, fullBins: number[]) {
  return areAllRepackPacksComplete(
    repackConfigs,
    ruleFields,
    { repackSlots: [anySlot], repackSiftRules: rules },
    (b) => (fullBins.includes(b.binNumber) ? fullPack : []),
  );
}

test("repack is complete once every pack bin has met its pack limit", () => {
  assert.equal(packsComplete(null, [1, 2]), false);
  assert.equal(packsComplete(null, [1, 2, 3]), true);
});

test("the sift bin doesn't need a complete pack for repack to finish", () => {
  assert.equal(packsComplete(siftRules, [2, 3]), true);
  assert.equal(packsComplete(siftRules, [1, 2]), false);
});

const multiSet = {
  repackSlots: [anySlot],
  repackUniqueBy: null,
  repackSiftRules: null,
  repackMultiplePacks: true,
};

function binCards(binNumber: number, count: number) {
  return Array.from({ length: count }, (_, i) => ({
    binNumber,
    scannedAt: i + 1,
    card: toRuleCard({ id: `b${binNumber}-${i}`, price: 1, prices: { usd: 1 } }, {}),
  }));
}

function repackMulti(contents: ReturnType<typeof binCards>, binOneRoom: number) {
  return evaluateRepackBin(
    toRuleCard({ price: 1, prices: { usd: 1 } }, {}),
    repackConfigs,
    ruleFields,
    multiSet,
    (b) => getRepackBinCards(contents, b, multiSet, ruleFields),
    (b) => (b.binNumber === 1 ? binOneRoom : Number.POSITIVE_INFINITY),
  )?.binNumber;
}

test("multiple packs: a bin with a finished pack starts a new one", () => {
  assert.equal(repackMulti(binCards(1, 10), Number.POSITIVE_INFINITY), 1);
});

test("multiple packs: a bin without room for a whole pack is skipped", () => {
  assert.equal(repackMulti(binCards(1, 10), 5), 2);
});

test("multiple packs: a pack already started keeps filling", () => {
  assert.equal(repackMulti(binCards(1, 13), 2), 1);
});

test("multiple packs: only the cards since the last finished pack count", () => {
  assert.equal(getRepackBinCards(binCards(1, 23), repackBins[0], multiSet, ruleFields).length, 3);
  assert.equal(
    getRepackBinCards(binCards(1, 23), repackBins[0], { ...multiSet, repackMultiplePacks: false }, ruleFields).length,
    23,
  );
});

test("multiple packs: repack finishes once no bin can start another pack", () => {
  const contents = [...binCards(1, 10), ...binCards(2, 20), ...binCards(3, 10)];
  const complete = (room: number) =>
    areAllRepackPacksComplete(
      repackConfigs,
      ruleFields,
      multiSet,
      (b) => getRepackBinCards(contents, b, multiSet, ruleFields),
      () => room,
    );
  assert.equal(complete(5), true);
  assert.equal(complete(Number.POSITIVE_INFINITY), false);
});

function repackUnique(
  card: object,
  uniqueBy: string | null,
  inFirstPack: object[],
  repackAllowedDuplicates?: number,
) {
  return evaluateRepackBin(
    toRuleCard(card, {}),
    repackConfigs,
    ruleFields,
    {
      repackSlots: [anySlot],
      repackUniqueBy: uniqueBy,
      repackSiftRules: null,
      repackAllowedDuplicates,
    },
    (b) => (b === repackBins[0] ? inFirstPack.map((c) => toRuleCard(c, {})) : []),
  );
}

const bolt = { id: "bolt-m10", name: "Lightning Bolt", colors: ["R"], price: 1, prices: { usd: 1 } };
const boltReprint = { ...bolt, id: "bolt-2x2", name: " lightning bolt " };
const shock = { id: "shock", name: "Shock", colors: ["R"], price: 1, prices: { usd: 1 } };

test("repack duplicates: allowed keeps adding to the same pack", () => {
  assert.equal(repackUnique(bolt, null, [bolt]), repackBins[0]);
});

test("repack duplicates: printing only skips the exact same printing", () => {
  assert.equal(repackUnique(bolt, REPACK_UNIQUE_BY_PRINTING, [bolt]), repackBins[1]);
  assert.equal(repackUnique(boltReprint, REPACK_UNIQUE_BY_PRINTING, [bolt]), repackBins[0]);
});

test("repack duplicates: name skips any printing with the same name", () => {
  assert.equal(repackUnique(boltReprint, REPACK_UNIQUE_BY_NAME, [bolt]), repackBins[1]);
  assert.equal(repackUnique(shock, REPACK_UNIQUE_BY_NAME, [bolt]), repackBins[0]);
});

test("repack duplicates: a game field compares that field's value", () => {
  assert.equal(repackUnique(shock, "color", [bolt]), repackBins[1]);
  assert.equal(
    repackUnique({ ...shock, colors: ["U"] }, "color", [bolt]),
    repackBins[0],
  );
});

test("repack duplicates: allowed extra copies let a card repeat up to that many times", () => {
  assert.equal(repackUnique(bolt, REPACK_UNIQUE_BY_PRINTING, [bolt], 1), repackBins[0]);
  assert.equal(repackUnique(bolt, REPACK_UNIQUE_BY_PRINTING, [bolt, bolt], 1), repackBins[1]);
  assert.equal(repackUnique(bolt, REPACK_UNIQUE_BY_PRINTING, [bolt, bolt], 2), repackBins[0]);
});

test("repack duplicates: zero allowed extra copies keeps every card unique", () => {
  assert.equal(repackUnique(bolt, REPACK_UNIQUE_BY_PRINTING, [bolt], 0), repackBins[1]);
});

test("repack duplicates: a card without the field is never a duplicate", () => {
  assert.equal(
    repackUnique({ ...shock, colors: [] }, "color", [{ ...bolt, colors: [] }]),
    repackBins[0],
  );
});

const greenFull = bin(5, colors[4].rules.conditions, { overflowBin: 6 });
const overflowBin = bin(6, []);
const overflowConfigs = [...colors.slice(0, 4), greenFull, overflowBin, catchAll];
const green = { colors: ["G"] };
const fullBins = (...numbers: number[]) => (b: BinConfig) => numbers.includes(b.binNumber);

test("overflow: a full bin sends the card to its overflow bin", () => {
  assert.equal(evaluateCardBin(green, overflowConfigs, fields, undefined, undefined, fullBins(5)), overflowBin);
});

test("overflow: a bin with room keeps the card", () => {
  assert.equal(evaluateCardBin(green, overflowConfigs, fields, undefined, undefined, fullBins()), greenFull);
});

test("overflow: chains through full overflow bins", () => {
  const chained = [...colors.slice(0, 4), greenFull, { ...overflowBin, overflowBin: 8 }, catchAll, bin(8, [])];
  assert.equal(
    evaluateCardBin(green, chained, fields, undefined, undefined, fullBins(5, 6))?.binNumber,
    8,
  );
});

test("overflow: stays on the last bin when the whole chain is full", () => {
  assert.equal(evaluateCardBin(green, overflowConfigs, fields, undefined, undefined, fullBins(5, 6)), overflowBin);
});

test("overflow: a disabled or catch-all target is ignored", () => {
  const disabled = [...colors.slice(0, 4), greenFull, { ...overflowBin, isDisabled: true }, catchAll];
  assert.equal(evaluateCardBin(green, disabled, fields, undefined, undefined, fullBins(5))?.binNumber, 5);
  const toCatchAll = [...colors.slice(0, 4), { ...greenFull, overflowBin: 7 }, catchAll];
  assert.equal(evaluateCardBin(green, toCatchAll, fields, undefined, undefined, fullBins(5))?.binNumber, 5);
});

test("overflow: a bin at its copy limit overflows instead of falling through", () => {
  const limited = [...colors.slice(0, 4), { ...greenFull, maxCopies: 1 }, overflowBin, catchAll];
  assert.equal(evaluateCardBin(green, limited, fields, () => 1)?.binNumber, 6);
});

test("overflow: an overflow bin's own rules are ignored", () => {
  const ruled = [...colors.slice(0, 4), greenFull, { ...overflowBin, rules: priceBin.rules }, catchAll];
  assert.equal(evaluateCardBin({ colors: [], prices: { usd: 5 } }, ruled, fields)?.binNumber, 7);
  assert.equal(isOverflowTarget(ruled, 6), true);
  assert.equal(isOverflowTarget(ruled, 5), false);
});

test("overflow: the catch-all can overflow too", () => {
  const catchAllOverflow = [...colors, { ...catchAll, overflowBin: 8 }, bin(8, [])];
  assert.equal(
    evaluateCardBin({ colors: [] }, catchAllOverflow, fields, undefined, undefined, fullBins(7))?.binNumber,
    8,
  );
});

const mtgRuleFields = withScanRuleFields(fields, [], "mtg");

test("the numeric collector number field is added for every game with collector numbers", () => {
  const hasField = (gameKey?: string | null) =>
    withScanRuleFields(fields, [], gameKey).some((f) => f.field === SCAN_RULE_COLLECTOR_NUMBER_FIELD);
  assert.equal(hasField("mtg"), true);
  assert.equal(hasField("pokemon"), true);
  assert.equal(hasField("yugioh"), true);
  assert.equal(hasField("sorcery"), false);
  assert.equal(hasField(null), false);
  assert.equal(hasField(), false);
});

test("rule editors offer the collector number field beyond Magic only once it is released", () => {
  const offers = (gameKey: string, isReleasedForEveryGame: boolean) =>
    withCollectorNumberRuleFieldWhenReleased(
      withScanRuleFields(fields, [], gameKey),
      gameKey,
      isReleasedForEveryGame,
    ).some((f) => f.field === SCAN_RULE_COLLECTOR_NUMBER_FIELD);
  assert.equal(offers("mtg", false), true);
  assert.equal(offers("yugioh", false), false);
  assert.equal(offers("yugioh", true), true);
});

test("a 1 to 5 collector number rule sends Yu-Gi-Oh! EN001 to EN005 to one bin", () => {
  const yugiohRuleFields = withScanRuleFields(fields, [], "yugioh");
  const firstFive = bin(1, [
    { id: "from", field: SCAN_RULE_COLLECTOR_NUMBER_FIELD, operator: "gte", value: 1 },
    { id: "to", field: SCAN_RULE_COLLECTOR_NUMBER_FIELD, operator: "lte", value: 5 },
  ]);
  const route = (collectorNumber: string) =>
    evaluateCardBin(toRuleCard({ collectorNumber }, {}), [firstFive, catchAll], yugiohRuleFields);
  for (const number of ["EN001", "EN003", "EN005"]) assert.equal(route(number), firstFive, number);
  for (const number of ["EN006", "EN105"]) assert.equal(route(number), catchAll, number);
});

test("collector numbers are read as their last run of digits", () => {
  const cases: [string | undefined, number | null][] = [
    ["144", 144],
    ["144a", 144],
    ["1★", 1],
    ["A-12", 12],
    ["CLB-144a", 144],
    ["2XM-1", 1],
    ["10E-31", 31],
    ["★", null],
    [undefined, null],
  ];
  for (const [collectorNumber, expected] of cases) {
    const ruleCard = toRuleCard({ collectorNumber }, {});
    assert.equal(getCardValue(ruleCard, SCAN_RULE_COLLECTOR_NUMBER_FIELD, mtgRuleFields), expected, collectorNumber);
  }
});

test("collector number rules compare numerically", () => {
  const from100 = bin(1, [{ id: "cn", field: SCAN_RULE_COLLECTOR_NUMBER_FIELD, operator: "gte", value: 100 }]);
  const exactly144 = bin(2, [{ id: "cn", field: SCAN_RULE_COLLECTOR_NUMBER_FIELD, operator: "equals", value: 144 }]);
  const route = (collectorNumber: string, configs: BinConfig[]) =>
    evaluateCardBin(
      toRuleCard({ collectorNumber, raw: { collector_number: collectorNumber } }, {}),
      configs,
      mtgRuleFields,
    );
  assert.equal(route("CLB-144a", [from100, catchAll]), from100);
  assert.equal(route("2XM-1", [from100, catchAll]), catchAll);
  assert.equal(route("144a", [exactly144, catchAll]), exactly144);
  assert.equal(route("145", [exactly144, catchAll]), catchAll);
});

test("language rules route by the matched card's language", () => {
  const languageFields = withCardLanguageRuleField(mtgRuleFields, { gameLanguages: ["en", "fr", "ja"] });
  const languageField = languageFields.find((f) => f.field === SCAN_RULE_LANGUAGE_FIELD);
  assert.deepEqual(languageField?.options?.map((option) => option.value), ["en", "fr", "ja"]);
  assert.equal(withCardLanguageRuleField(languageFields).length, languageFields.length);

  const french = bin(1, [{ id: "lang", field: SCAN_RULE_LANGUAGE_FIELD, operator: "in", value: ["fr"] }]);
  const asian = bin(2, [{ id: "lang", field: SCAN_RULE_LANGUAGE_FIELD, operator: "in", value: ["ja", "ko"] }]);
  const notEnglish = bin(3, [{ id: "lang", field: SCAN_RULE_LANGUAGE_FIELD, operator: "not_in", value: ["en"] }]);
  const route = (lang: string | undefined, binConfigs: BinConfig[]) =>
    evaluateCardBin(toRuleCard({ lang }, {}), binConfigs, languageFields);
  assert.equal(route("fr", [french, asian, catchAll]), french);
  assert.equal(route("ko", [french, asian, catchAll]), asian);
  assert.equal(route("en", [french, asian, catchAll]), catchAll);
  assert.equal(route(undefined, [french, asian, catchAll]), catchAll);
  assert.equal(route("de", [notEnglish, catchAll]), notEnglish);
  assert.equal(route("en", [notEnglish, catchAll]), catchAll);
});

test("boolean fields read true, false and unknown from booleans, numbers and text", () => {
  const promoField: FieldMeta = buildFieldDefinition({ field: "promo", label: "Promo", type: "boolean", path: "promo" });
  const value = (promo: unknown) => getCardValue({ promo } as never, "promo", [promoField]);
  assert.deepEqual(promoField.options?.map((option) => option.value), ["true", "false"]);
  assert.equal(value(true), "true");
  assert.equal(value(0), "false");
  assert.equal(value("Yes"), "true");
  assert.equal(value(undefined), null);
  assert.equal(evaluateCondition({ promo: true } as never, { id: "c", field: "promo", operator: "equals", value: "true" }, [promoField]), true);
  assert.equal(evaluateCondition({ promo: false } as never, { id: "c", field: "promo", operator: "equals", value: "true" }, [promoField]), false);
  assert.equal(evaluateCondition({} as never, { id: "c", field: "promo", operator: "is_null", value: "" }, [promoField]), true);
});

test("date fields compare by calendar day whatever separator or time the source uses", () => {
  const releasedField = buildFieldDefinition({ field: "released", label: "Released", type: "date", path: "released_at" });
  const matches = (releasedAt: unknown, operator: "equals" | "gt" | "lte", value: string) =>
    evaluateCondition({ released_at: releasedAt } as never, { id: "c", field: "released", operator, value }, [releasedField]);
  assert.equal(matches("2024/03/01", "equals", "2024-03-01"), true);
  assert.equal(matches("2024-03-01T12:00:00Z", "equals", "2024-03-01"), true);
  assert.equal(matches("2024-03-02", "gt", "2024-03-01"), true);
  assert.equal(matches("2024-02-29", "gt", "2024-03-01"), false);
  assert.equal(matches("2024-03-01", "lte", "2024-03-01"), true);
  assert.equal(matches(undefined, "gt", "2000-01-01"), false);
});

test("rules keep the game's own price fields next to the finish-aware market value", () => {
  const gameFields: FieldMeta[] = [
    ...fields,
    { field: "priceFoil", label: "Foil Price", type: "numeric", path: "priceFoil", operators: [] },
    { field: "priceFoilEur", label: "Price Foil (EUR)", type: "numeric", path: "priceFoilEur", operators: [] },
  ];
  const offered = withScanRuleFields(gameFields, []).map((field) => field.field);
  assert.ok(offered.includes("price"));
  assert.ok(offered.includes("priceFoil"));
  assert.ok(offered.includes("priceFoilEur"));
  assert.ok(offered.includes("marketValueUsd"));
  assert.ok(offered.includes("marketValueEur"));
  assert.ok(offered.includes("color"));

  const overFive: BinRuleGroup = {
    id: "price",
    combinator: "and",
    conditions: [{ id: "value", field: "marketValueUsd", operator: "gt", value: 5 }],
  };
  const foilOnlyPromo = { price: null, priceFoil: 5.28 };
  const ruleFields = withScanRuleFields(gameFields, []);
  assert.equal(evaluateCondition(toRuleCard(foilOnlyPromo, { isFoil: true }), overFive.conditions[0] as BinCondition, ruleFields), true);
  assert.equal(evaluateCondition(toRuleCard({ price: 3.71, priceFoil: 6 }, { isFoil: false }), overFive.conditions[0] as BinCondition, ruleFields), false);
  assert.equal(evaluateCondition(toRuleCard({ price: 3.71, priceFoil: 6 }, { isFoil: true }), overFive.conditions[0] as BinCondition, ruleFields), true);
});
