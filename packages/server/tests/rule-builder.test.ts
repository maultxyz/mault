import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addConditionToRuleGroup,
  binCheckOrder,
  binsOutsideCheckOrder,
  firstBinFreeForNewRule,
  buildFieldDefinition,
  createDefaultRuleCondition,
  findRuleWarnings,
  moveCheckStep,
  moveCheckedFirstBin,
  previewBinDestinations,
  ruleBuilderOperators,
  ruleGroupDepth,
  summarizeRuleCondition,
  toRuleCard,
  withScanRuleFields,
  withoutEmptyRuleGroups,
  evaluateCardBin,
  SCAN_RULE_MARKET_VALUE_USD_FIELD,
  type BinCondition,
  type BinConfig,
  type BinRuleGroup,
  type FieldMeta,
} from "@magic-vault/shared";

const rarity = buildFieldDefinition({
  field: "rarity",
  label: "Rarity",
  type: "enum",
  path: "rarity",
  options: [
    { value: "common", label: "Common" },
    { value: "rare", label: "Rare" },
    { value: "mythic", label: "Mythic" },
  ],
});
const colors = buildFieldDefinition({
  field: "colors",
  label: "Colors",
  type: "set",
  path: "colors",
  options: [
    { value: "R", label: "Red" },
    { value: "U", label: "Blue" },
  ],
});
const cardName = buildFieldDefinition({ field: "name", label: "Name", type: "string", path: "name" });
const power = buildFieldDefinition({ field: "power", label: "Power", type: "numeric", path: "power" });
const fieldDefinitions: FieldMeta[] = [cardName, power, rarity, colors];
const ruleFieldDefinitions = withScanRuleFields(fieldDefinitions, [], "mtg");

let nextId = 0;
const createId = () => `id-${nextId++}`;

function rules(...conditions: Omit<BinCondition, "id">[]): BinRuleGroup {
  return {
    id: createId(),
    combinator: "and",
    conditions: conditions.map((condition) => ({ ...condition, id: createId() })),
  };
}

function bin(binNumber: number, overrides: Partial<BinConfig> = {}): BinConfig {
  return { guid: `bin-${binNumber}`, binNumber, rules: rules(), ...overrides };
}

test("a new condition starts on a common field with its first common operator", () => {
  const condition = createDefaultRuleCondition(fieldDefinitions, createId);
  assert.equal(condition?.field, "colors");
  assert.equal(condition?.operator, "contains_any");
  assert.deepEqual(condition?.value, []);
  assert.equal(createDefaultRuleCondition([], createId), null);
});

test("operators split into common ones and the rest, keeping the one in use visible", () => {
  const split = ruleBuilderOperators(rarity, "in");
  assert.deepEqual(split.common.map((operator) => operator.value), ["in", "not_in"]);
  assert.ok(split.more.some((operator) => operator.value === "count_gt"));
  const withCurrent = ruleBuilderOperators(rarity, "count_gt");
  assert.ok(withCurrent.common.some((operator) => operator.value === "count_gt"));
  assert.ok(!withCurrent.more.some((operator) => operator.value === "count_gt"));
});

test("condition summaries use option labels, list joins and prices", () => {
  const anyRarity = summarizeRuleCondition(
    { id: "a", field: "rarity", operator: "in", value: ["rare", "mythic"] },
    ruleFieldDefinitions,
  );
  assert.deepEqual(anyRarity, {
    fieldLabel: "Rarity",
    operatorLabelKey: "is",
    values: ["Rare", "Mythic"],
    valueListJoin: "or",
  });
  const allColors = summarizeRuleCondition(
    { id: "b", field: "colors", operator: "contains_all", value: ["R", "U"] },
    ruleFieldDefinitions,
  );
  assert.equal(allColors.operatorLabelKey, "includesAll");
  assert.equal(allColors.valueListJoin, "and");
  const price = summarizeRuleCondition(
    { id: "c", field: SCAN_RULE_MARKET_VALUE_USD_FIELD, operator: "gte", value: 5 },
    ruleFieldDefinitions,
  );
  assert.equal(price.operatorLabelKey, "atLeast");
  assert.match(price.values[0], /5/);
  assert.match(price.values[0], /\$/);
});

test("warnings flag a missing catch-all, empty values and shadowed bins", () => {
  const configs = [
    bin(1, { rules: rules({ field: "rarity", operator: "in", value: ["rare", "mythic"] }) }),
    bin(2, { rules: rules({ field: "rarity", operator: "in", value: ["rare"] }) }),
    bin(3, { rules: rules({ field: "rarity", operator: "in", value: [] }) }),
    bin(4),
  ];
  assert.deepEqual(findRuleWarnings(configs), [
    { kind: "noCatchAll", binNumber: null },
    { kind: "incomplete", binNumber: 3, conditionCount: 1 },
    { kind: "shadowed", binNumber: 2, shadowedByBinNumber: 1 },
  ]);
});

test("a copy limit on the earlier bin means the later bin is not shadowed", () => {
  const sameRules = () => rules({ field: "rarity", operator: "in", value: ["rare"] });
  const configs = [
    bin(1, { rules: sameRules(), maxCopies: 4 }),
    bin(2, { rules: sameRules() }),
    bin(3, { isCatchAll: true }),
  ];
  assert.deepEqual(findRuleWarnings(configs), []);
});

test("check order lists pick lists, low matches, bins checked first, ordinary bins, then everything else", () => {
  const rare = () => rules({ field: "rarity", operator: "in", value: ["rare"] });
  const configs = [
    bin(1, { rules: rare() }),
    bin(2, { rules: rare(), isOverride: true, overridePriority: 2 }),
    bin(3, { rules: rare(), isOverride: true, overridePriority: 1 }),
    bin(4, { rules: rare(), isDisabled: true }),
    bin(5, { isCatchAll: true, lowMatchPercent: 80 }),
  ];
  assert.deepEqual(
    binCheckOrder(configs).map((step) => `${step.kind}:${step.binNumber}`),
    ["lowMatch:5", "first:3", "first:2", "rules:1", "everythingElse:5"],
  );
  assert.deepEqual([...(moveCheckedFirstBin(configs, 2, "earlier") ?? [])], [
    [2, 1],
    [3, 2],
  ]);
  assert.equal(moveCheckedFirstBin(configs, 3, "earlier"), null);
  assert.equal(moveCheckedFirstBin(configs, 1, "later"), null);
});

test("bins without a step are listed as unused and the first free one takes a new rule", () => {
  const rare = () => rules({ field: "rarity", operator: "in", value: ["rare"] });
  const configs = [
    bin(1, { rules: rare() }),
    bin(2, { isDisabled: true }),
    bin(3),
    bin(4, { isCatchAll: true }),
  ];
  assert.deepEqual(binsOutsideCheckOrder(configs).map((config) => config.binNumber), [2, 3]);
  assert.equal(firstBinFreeForNewRule(configs)?.binNumber, 3);
  assert.equal(firstBinFreeForNewRule([bin(1, { rules: rare() }), bin(2, { isCatchAll: true })]), null);
});

test("moving a step makes every rule bin checked in the shown order", () => {
  const rare = () => rules({ field: "rarity", operator: "in", value: ["rare"] });
  const configs = [bin(1, { rules: rare() }), bin(2, { rules: rare() }), bin(3, { rules: rare() }), bin(4, { isCatchAll: true })];
  const priorities = moveCheckStep(configs, 3, "earlier");
  assert.deepEqual([...(priorities ?? [])], [[1, 1], [3, 2], [2, 3]]);
  const moved = configs.map((config) =>
    priorities?.has(config.binNumber)
      ? { ...config, isOverride: true, overridePriority: priorities.get(config.binNumber) }
      : config,
  );
  assert.deepEqual(binCheckOrder(moved).map((step) => step.binNumber), [1, 3, 2, 4]);
  assert.equal(evaluateCardBin(toRuleCard({ rarity: "rare" }, { isFoil: false }), moved, ruleFieldDefinitions)?.binNumber, 1);
  assert.equal(moveCheckStep(configs, 1, "earlier"), null);
});

test("adding to a rule appends when it can and wraps when the logic differs", () => {
  const rare = { id: "a", field: "rarity", operator: "in" as const, value: ["rare"] };
  const red = { id: "b", field: "colors", operator: "contains_any" as const, value: ["R"] };
  const blue = { id: "c", field: "colors", operator: "contains_any" as const, value: ["U"] };
  const single: BinRuleGroup = { id: "root", combinator: "and", conditions: [rare] };
  const either = addConditionToRuleGroup(single, red, "or", 2, createId);
  assert.equal(either?.id, "root");
  assert.equal(either?.combinator, "or");
  const both: BinRuleGroup = { id: "root", combinator: "and", conditions: [rare, red] };
  const wrapped = addConditionToRuleGroup(both, blue, "or", 2, createId);
  assert.equal(wrapped?.combinator, "or");
  assert.deepEqual(wrapped?.conditions, [both, blue]);
  assert.equal(ruleGroupDepth(wrapped as BinRuleGroup), 1);
  assert.equal(addConditionToRuleGroup(wrapped as BinRuleGroup, rare, "and", 1, createId), null);
  const afterRemoval = withoutEmptyRuleGroups({ ...(wrapped as BinRuleGroup), conditions: [both] });
  assert.deepEqual(afterRemoval, both);
});
