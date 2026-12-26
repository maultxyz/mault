import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addPassSchema,
  binsWithChangedPriority,
  binsWithCheckedFirstMove,
  explainSortTest,
  sortTestCardValueText,
  sortTestReasonMessage,
  type BinConfig,
  type BinSet,
} from "@magic-vault/shared";

const bin = (binNumber: number, overrides: Partial<BinConfig> = {}): BinConfig => ({
  guid: `bin-${binNumber}`,
  binNumber,
  rules: { id: `rules-${binNumber}`, combinator: "and", conditions: [] },
  isCatchAll: false,
  isOverride: false,
  overridePriority: null,
  lowMatchPercent: null,
  maxCopies: null,
  maxCopiesBy: null,
  overflowBin: null,
  isDisabled: false,
  pickList: null,
  repackPriority: null,
  lastEmptiedAt: null,
  ...overrides,
});

const fieldDefinitions = [
  { field: "rarity", path: "rarity", label: "Rarity", type: "string" as const, operators: [] },
];
const rareRules = {
  id: "rare",
  combinator: "and" as const,
  conditions: [{ id: "c", field: "rarity", operator: "equals" as const, value: "rare" }],
};
const configs = [bin(1, { rules: rareRules }), bin(2, { isCatchAll: true })];
const binSet = { isActive: true } as BinSet;

test("a card matching a bin's rules goes there, with each condition checked", () => {
  const explanation = explainSortTest({
    card: { name: "Rare card", rarity: "rare" },
    binSet,
    configs,
    fieldDefinitions,
  });
  assert.equal(explanation.binNumber, 1);
  assert.equal(explanation.reason, "rules");
  assert.deepEqual(
    explanation.binChecks.map((check) => [check.binNumber, check.matched]),
    [[1, true]],
  );
  const condition = explanation.binChecks[0].check.items[0];
  assert.equal("cardValue" in condition && condition.cardValue, "rare");
});

test("a card no bin's rules match falls to the catch-all", () => {
  const explanation = explainSortTest({
    card: { name: "Common card", rarity: "common" },
    binSet,
    configs,
    fieldDefinitions,
  });
  assert.equal(explanation.binNumber, 2);
  assert.equal(explanation.reason, "noRuleMatched");
  assert.equal(explanation.binChecks[0].matched, false);
});

test("an alphabet card without a letter bin is explained as a catch-all", () => {
  const explanation = explainSortTest({ card: { name: "Rare card", rarity: "rare" }, binSet, configs, fieldDefinitions });
  assert.deepEqual(sortTestReasonMessage({ ...explanation, reason: "alphabet", alphabetLetter: null }), {
    key: "alphabetCatchAll",
    values: { bin: 1 },
  });
  assert.deepEqual(sortTestReasonMessage({ ...explanation, reason: "overflow", matchedBinNumber: 1, binNumber: 2 }), {
    key: "overflow",
    values: { matched: 1, bin: 2 },
  });
});

test("card values read as text, and empty ones as nothing", () => {
  assert.equal(sortTestCardValueText(["R", "G"]), "R, G");
  assert.equal(sortTestCardValueText(0), "0");
  assert.equal(sortTestCardValueText(false), "false");
  for (const empty of [null, undefined, "", []]) assert.equal(sortTestCardValueText(empty), null);
});

test("moving a checked-first bin changes only the priorities that differ, and undoing it changes none", () => {
  const checkedFirst = [1, 2, 3].map((binNumber) =>
    bin(binNumber, { rules: rareRules, isOverride: true, overridePriority: binNumber }),
  );
  const moved = binsWithCheckedFirstMove(checkedFirst, 2, "earlier");
  assert.deepEqual(
    binsWithChangedPriority(checkedFirst, moved).map((config) => config.binNumber),
    [1, 2],
  );
  const movedBack = binsWithCheckedFirstMove(moved, 2, "later");
  assert.equal(binsWithChangedPriority(checkedFirst, movedBack).length, 0);
  assert.equal(binsWithCheckedFirstMove(checkedFirst, 1, "earlier"), checkedFirst);
});

test("sorting again with an existing preset needs that preset", () => {
  assert.equal(addPassSchema.safeParse({ source: "existing", existingPresetGuid: null }).success, false);
  assert.equal(addPassSchema.safeParse({ source: "existing", existingPresetGuid: "preset" }).success, true);
});
