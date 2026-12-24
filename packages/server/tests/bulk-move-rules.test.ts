import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BULK_MOVE_STAY_TARGET,
  bulkMoveRulesFormSchema,
  collectionGuidFromMoveTarget,
  collectionMoveTarget,
  firstMatchingMoveRuleIndex,
  planBulkMove,
  toRuleCard,
  withScanRuleFields,
  type BinCondition,
  type BinRuleGroup,
  type FieldMeta,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";

const fields = withScanRuleFields(
  [{ field: "rarity", path: "rarity", label: "Rarity", type: "string", operators: [] } as unknown as FieldMeta],
  ["Foil"],
  "mtg",
);

function rule(...conditions: Partial<BinCondition>[]): BinRuleGroup {
  return {
    id: "rule",
    combinator: "and",
    conditions: conditions.map((condition, index) => ({
      id: String(index),
      field: "rarity",
      operator: "equals",
      value: "",
      ...condition,
    })) as BinCondition[],
  };
}

function ruleCard(rarity: string) {
  const card = { id: rarity, name: rarity, rarity, raw: { rarity } } as unknown as PlayingCardWithDistance;
  return toRuleCard(card, { isFoil: false, foilType: null, stamp: null });
}

test("a card goes to the first rule it matches", () => {
  const rules = [rule({ value: "mythic" }), rule({ operator: "not_equals", value: "common" })];
  assert.equal(firstMatchingMoveRuleIndex(ruleCard("mythic"), rules, fields), 0);
  assert.equal(firstMatchingMoveRuleIndex(ruleCard("rare"), rules, fields), 1);
  assert.equal(firstMatchingMoveRuleIndex(ruleCard("common"), rules, fields), null);
});

test("rules with the same destination become one move and staying cards aren't moved", () => {
  const plan = planBulkMove(
    { scanIdsByRule: [["a"], ["b"], ["c"], []], unmatchedScanIds: ["d", "e"] },
    {
      rules: [
        { rules: rule(), target: "box" },
        { rules: rule(), target: BULK_MOVE_STAY_TARGET },
        { rules: rule(), target: "box" },
        { rules: rule(), target: "empty" },
      ],
      fallbackTarget: BULK_MOVE_STAY_TARGET,
    },
  );
  assert.deepEqual(plan, { moves: [{ target: "box", scanIds: ["a", "c"] }], stayingCount: 3 });
});

test("unmatched cards go to the everything else destination", () => {
  const fallbackTarget = collectionMoveTarget("bulk");
  const plan = planBulkMove(
    { scanIdsByRule: [[]], unmatchedScanIds: ["a"] },
    { rules: [{ rules: rule(), target: "box" }], fallbackTarget },
  );
  assert.deepEqual(plan, { moves: [{ target: fallbackTarget, scanIds: ["a"] }], stayingCount: 0 });
  assert.equal(collectionGuidFromMoveTarget(fallbackTarget), "bulk");
  assert.equal(collectionGuidFromMoveTarget("box"), null);
});

test("empty or half-filled rules and rules without a destination are refused", () => {
  const isValid = (rules: BinRuleGroup, target = "box") =>
    bulkMoveRulesFormSchema.safeParse({ rules: [{ rules, target }], fallbackTarget: BULK_MOVE_STAY_TARGET }).success;
  assert.equal(isValid(rule({ value: "rare" })), true);
  assert.equal(isValid(rule()), false);
  assert.equal(isValid(rule({ operator: "not_in", value: [] })), false);
  assert.equal(isValid(rule({ value: "rare" }), ""), false);
});
