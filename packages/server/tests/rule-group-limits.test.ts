import assert from "node:assert/strict";
import { test } from "node:test";
import {
  RULE_GROUP_MAX_CONDITIONS,
  RULE_GROUP_MAX_DEPTH,
  RULE_GROUP_MAX_SERIALIZED_LENGTH,
} from "../src/lib/constants/rule-groups";
import { isRuleGroupWithinLimits, ruleGroupSchema } from "../src/lib/rule-groups";

function condition(index: number, value: string | string[] = "x") {
  return { id: `c${index}`, field: "name", operator: "equals", value };
}

function nestedGroup(depth: number): unknown {
  let group: unknown = { id: "leaf", combinator: "and", conditions: [condition(0)] };
  for (let level = 1; level < depth; level++) {
    group = { id: `g${level}`, combinator: "and", conditions: [group] };
  }
  return group;
}

test("rule groups within the depth, condition and size limits are accepted", () => {
  const group = nestedGroup(RULE_GROUP_MAX_DEPTH);
  assert.equal(isRuleGroupWithinLimits(group), true);
  assert.equal(ruleGroupSchema.safeParse(group).success, true);
});

test("rule groups past the depth limit are refused", () => {
  const group = nestedGroup(RULE_GROUP_MAX_DEPTH + 1);
  assert.equal(isRuleGroupWithinLimits(group), false);
  assert.equal(ruleGroupSchema.safeParse(group).success, false);
});

test("rule groups with too many conditions are refused", () => {
  const conditions = Array.from({ length: RULE_GROUP_MAX_CONDITIONS + 1 }, (_, index) => condition(index));
  assert.equal(isRuleGroupWithinLimits({ id: "root", combinator: "or", conditions }), false);
});

test("oversized rule groups and non-groups are refused", () => {
  const value = ["a".repeat(RULE_GROUP_MAX_SERIALIZED_LENGTH)];
  assert.equal(
    isRuleGroupWithinLimits({ id: "root", combinator: "or", conditions: [condition(0, value)] }),
    false,
  );
  assert.equal(isRuleGroupWithinLimits(null), false);
  assert.equal(isRuleGroupWithinLimits({ id: "root" }), false);
});
