import assert from "node:assert/strict";
import { test } from "node:test";
import { conditionBadgeGrade } from "@magic-vault/shared";

test("tile badges show the grade on the organization's scale and hide near mint", () => {
  assert.equal(conditionBadgeGrade({ condition: "LP", cardmarketCondition: "EX" }, "cardmarket"), "EX");
  assert.equal(conditionBadgeGrade({ condition: "LP" }, "cardmarket"), "EX");
  assert.equal(conditionBadgeGrade({ condition: "LP", cardmarketCondition: "EX" }, "tcgplayer"), "LP");
  assert.equal(conditionBadgeGrade({ condition: "NM", cardmarketCondition: "MT" }, "cardmarket"), "MT");
  assert.equal(conditionBadgeGrade({ condition: "NM" }, "cardmarket"), null);
  assert.equal(conditionBadgeGrade({}, "tcgplayer"), null);
});
