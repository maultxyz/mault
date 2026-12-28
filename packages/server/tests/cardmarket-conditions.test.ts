import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CARD_CONDITIONS,
  CARDMARKET_CONDITIONS,
  POWERTOOLS_CONDITION_CODES,
  cardmarketConditionFromText,
  cardmarketConditionOfUsCondition,
  cardmarketConditionsOfUsCondition,
  conditionFieldsOfGrade,
  conditionGradeOf,
  conditionGradeOptions,
  effectiveCardmarketCondition,
  resolveCardConditionWrite,
  toConditionScale,
  usConditionOfCardmarketCondition,
} from "@magic-vault/shared";

test("cardmarket conditions: US to Cardmarket matches the Powertools export codes", () => {
  for (const condition of CARD_CONDITIONS) {
    assert.equal(cardmarketConditionOfUsCondition(condition), POWERTOOLS_CONDITION_CODES[condition]);
  }
});

test("cardmarket conditions: every US grade survives a round trip", () => {
  for (const condition of CARD_CONDITIONS) {
    assert.equal(usConditionOfCardmarketCondition(cardmarketConditionOfUsCondition(condition)), condition);
  }
});

test("cardmarket conditions: Cardmarket grades map to their US grades", () => {
  assert.deepEqual(
    Object.fromEntries(CARDMARKET_CONDITIONS.map((grade) => [grade, usConditionOfCardmarketCondition(grade)])),
    { MT: "NM", NM: "NM", EX: "LP", GD: "MP", LP: "MP", PL: "HP", PO: "DMG" },
  );
  assert.deepEqual(cardmarketConditionsOfUsCondition("NM"), ["MT", "NM"]);
  assert.deepEqual(cardmarketConditionsOfUsCondition("MP"), ["GD", "LP"]);
});

test("cardmarket conditions: Cardmarket LP is never TCGplayer LP", () => {
  assert.equal(usConditionOfCardmarketCondition("LP"), "MP");
  assert.equal(cardmarketConditionOfUsCondition("LP"), "EX");
});

test("cardmarket conditions: the effective grade prefers the stored Cardmarket grade", () => {
  assert.equal(effectiveCardmarketCondition({ condition: "MP", cardmarketCondition: "LP" }), "LP");
  assert.equal(effectiveCardmarketCondition({ condition: "MP", cardmarketCondition: null }), "GD");
  assert.equal(effectiveCardmarketCondition({ condition: "bogus" }), "NM");
  assert.equal(conditionGradeOf({ condition: "MP", cardmarketCondition: "LP" }, "tcgplayer"), "MP");
  assert.equal(conditionGradeOf({ condition: "MP", cardmarketCondition: "LP" }, "cardmarket"), "LP");
});

test("cardmarket conditions: grade options follow the scale", () => {
  assert.deepEqual(conditionGradeOptions("tcgplayer").map((option) => option.value), CARD_CONDITIONS);
  assert.deepEqual(conditionGradeOptions("cardmarket").map((option) => option.value), CARDMARKET_CONDITIONS);
  assert.deepEqual(conditionFieldsOfGrade("LP", "cardmarket"), { condition: "MP", cardmarketCondition: "LP" });
  assert.deepEqual(conditionFieldsOfGrade("LP", "tcgplayer"), { condition: "LP", cardmarketCondition: null });
  assert.equal(conditionFieldsOfGrade("EX", "tcgplayer"), null);
  assert.equal(toConditionScale("cardmarket"), "cardmarket");
  assert.equal(toConditionScale("other"), "tcgplayer");
});

test("cardmarket conditions: a Cardmarket grade sets the matching US grade", () => {
  assert.deepEqual(resolveCardConditionWrite({ cardmarketCondition: "EX" }, null, true), {
    condition: "LP",
    cardmarketCondition: "EX",
  });
  assert.deepEqual(resolveCardConditionWrite({ condition: "NM", cardmarketCondition: "PO" }, null, true), {
    condition: "DMG",
    cardmarketCondition: "PO",
  });
  assert.equal(resolveCardConditionWrite({ cardmarketCondition: "DMG" }, null, true), null);
});

test("cardmarket conditions: with the flag off a Cardmarket grade is ignored", () => {
  assert.equal(resolveCardConditionWrite({ cardmarketCondition: "EX" }, null, false), undefined);
  assert.deepEqual(resolveCardConditionWrite({ condition: "HP", cardmarketCondition: "EX" }, null, false), {
    condition: "HP",
    cardmarketCondition: null,
  });
});

test("cardmarket conditions: an old app resending the same US grade keeps the Cardmarket grade", () => {
  const stored = { condition: "MP" as const, cardmarketCondition: "LP" as const };
  assert.deepEqual(resolveCardConditionWrite({ condition: "MP" }, stored, true), stored);
  assert.deepEqual(resolveCardConditionWrite({ condition: "MP" }, stored, false), stored);
  assert.deepEqual(resolveCardConditionWrite({ condition: "HP" }, stored, true), {
    condition: "HP",
    cardmarketCondition: null,
  });
  assert.deepEqual(resolveCardConditionWrite({ condition: "MP", cardmarketCondition: null }, stored, true), {
    condition: "MP",
    cardmarketCondition: null,
  });
  assert.equal(resolveCardConditionWrite({}, stored, true), undefined);
  assert.equal(resolveCardConditionWrite({ condition: "EX" }, stored, true), null);
});

test("cardmarket conditions: text from Cardmarket tools reads on the Cardmarket scale", () => {
  assert.equal(cardmarketConditionFromText("light_played"), "LP");
  assert.equal(cardmarketConditionFromText("LightPlayed"), "LP");
  assert.equal(cardmarketConditionFromText("NearMint"), "NM");
  assert.equal(cardmarketConditionFromText("mint"), "MT");
  assert.equal(cardmarketConditionFromText("EX"), "EX");
  assert.equal(cardmarketConditionFromText("Good"), "GD");
  assert.equal(cardmarketConditionFromText("PL"), "PL");
  assert.equal(cardmarketConditionFromText("Poor"), "PO");
  assert.equal(cardmarketConditionFromText("Moderately Played"), null);
  assert.equal(cardmarketConditionFromText(""), null);
});
