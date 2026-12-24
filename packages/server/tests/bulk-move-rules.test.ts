import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BULK_MOVE_STAY_TARGET,
  bulkMoveRulesFormSchema,
  collectionGuidFromMoveTarget,
  collectionMoveTarget,
  firstMatchingMoveRuleIndex,
  moveTargetForCard,
  moveTargetsOfRules,
  newestScannedCards,
  previewMoveRules,
  RULE_PREVIEW_SAMPLE_SIZE,
  toRuleCard,
  withScanRuleFields,
  type BinCondition,
  type BinRuleGroup,
  type FieldMeta,
  type PlayingCardWithDistance,
  type ScannedCard,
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

function scannedCard(scanId: string, rarity: string, scannedAt = 0): ScannedCard {
  return { scanId, scannedAt, card: { id: rarity, name: rarity, rarity } as unknown as PlayingCardWithDistance };
}

test("each card gets the destination of its rule and the rest get the everything else destination", () => {
  const plan = {
    rules: [
      { rules: rule({ value: "mythic" }), target: "box" },
      { rules: rule({ value: "rare" }), target: BULK_MOVE_STAY_TARGET },
    ],
    fallbackTarget: collectionMoveTarget("bulk"),
  };
  assert.equal(moveTargetForCard(ruleCard("mythic"), plan, fields), "box");
  assert.equal(moveTargetForCard(ruleCard("rare"), plan, fields), BULK_MOVE_STAY_TARGET);
  assert.equal(moveTargetForCard(ruleCard("common"), plan, fields), "collection:bulk");
  assert.deepEqual(moveTargetsOfRules(plan), ["box", "collection:bulk"]);
  assert.equal(collectionGuidFromMoveTarget("collection:bulk"), "bulk");
  assert.equal(collectionGuidFromMoveTarget("box"), null);
});

test("the example shows each recent card under its first rule and ignores unfinished rules", () => {
  const cards = [scannedCard("a", "mythic"), scannedCard("b", "rare"), scannedCard("c", "common")];
  const unfinished = rule({ operator: "not_in", value: [] });
  const preview = previewMoveRules(cards, [unfinished, rule({ value: "mythic" })], fields);
  assert.equal(preview.total, 3);
  assert.deepEqual(preview.cardsByRule.map((list) => list.map((card) => card.scanId)), [[], ["a"]]);
  assert.deepEqual(preview.unmatchedCards.map((card) => card.scanId), ["b", "c"]);
});

test("the example uses the newest cards across collections", () => {
  const older = Array.from({ length: RULE_PREVIEW_SAMPLE_SIZE }, (_, index) => scannedCard(`old-${index}`, "rare", index));
  const newest = newestScannedCards([older, [scannedCard("new", "rare", 1000)]]);
  assert.equal(newest.length, RULE_PREVIEW_SAMPLE_SIZE);
  assert.equal(newest[0].scanId, "new");
  assert.ok(!newest.some((card) => card.scanId === "old-0"));
});

test("empty or half-filled rules and rules without a destination are refused", () => {
  const isValid = (rules: BinRuleGroup, target = "box") =>
    bulkMoveRulesFormSchema.safeParse({ rules: [{ rules, target }], fallbackTarget: BULK_MOVE_STAY_TARGET }).success;
  assert.equal(isValid(rule({ value: "rare" })), true);
  assert.equal(isValid(rule()), false);
  assert.equal(isValid(rule({ operator: "not_in", value: [] })), false);
  assert.equal(isValid(rule({ value: "rare" }), ""), false);
});
