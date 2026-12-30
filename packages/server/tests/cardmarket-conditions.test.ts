import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_PERSISTED_SCAN_SETTINGS,
  parsePersistedScanSettings,
  raspberryPiRunFormSchema,
  CARD_CONDITIONS,
  CARDMARKET_CONDITIONS,
  POWERTOOLS_CONDITION_CODES,
  cardmarketConditionFromText,
  cardmarketConditionOfUsCondition,
  cardmarketConditionsOfUsCondition,
  conditionActivityValue,
  conditionFieldsOfActivityValue,
  parseCollectionCsv,
  conditionFieldsOfGrade,
  conditionGradeOf,
  conditionGradeOptions,
  conditionMultiplierLabel,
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

const POWERTOOLS_CSV = [
  "cardmarketId,quantity,name,set,condition,language,isSigned,price,comment,finishType,buyPrice,location",
  "260009,2,Totally Lost,Gatecrash,LP,English,false,0.12,,Regular,,",
  "260009,1,Totally Lost,Gatecrash,EX,English,false,0.12,,Foil,,",
  "260009,1,Totally Lost,Gatecrash,MT,English,false,0.12,,Regular,,",
].join("\n");

test("cardmarket conditions: Powertools files import their grades 1:1", () => {
  const parsed = parseCollectionCsv(POWERTOOLS_CSV, { cardmarketConditions: true });
  assert.equal(parsed.format, "powertools");
  assert.deepEqual(
    parsed.rows.map(({ condition, cardmarketCondition, quantity, isFoil, setName }) => ({
      condition,
      cardmarketCondition,
      quantity,
      isFoil,
      setName,
    })),
    [
      { condition: "MP", cardmarketCondition: "LP", quantity: 2, isFoil: null, setName: "Gatecrash" },
      { condition: "LP", cardmarketCondition: "EX", quantity: 1, isFoil: true, setName: "Gatecrash" },
      { condition: "NM", cardmarketCondition: "MT", quantity: 1, isFoil: null, setName: "Gatecrash" },
    ],
  );
});

test("cardmarket conditions: with the flag off files read exactly as before", () => {
  const parsed = parseCollectionCsv(POWERTOOLS_CSV);
  assert.equal(parsed.format, "generic");
  assert.ok(parsed.rows.every((row) => !("cardmarketCondition" in row)));
  const manabox = parseCollectionCsv("Name,Set code,Scryfall ID,Quantity,Condition\nBolt,lea,abc,1,light_played");
  assert.equal(manabox.rows[0].condition, "LP");
});

test("cardmarket conditions: ManaBox and Dragon Shield grades are Cardmarket grades", () => {
  const manabox = parseCollectionCsv("Name,Set code,Scryfall ID,Quantity,Condition\nBolt,lea,abc,1,light_played", {
    cardmarketConditions: true,
  });
  assert.deepEqual([manabox.rows[0].condition, manabox.rows[0].cardmarketCondition], ["MP", "LP"]);
  const dragonShield = parseCollectionCsv("Folder Name,Card Name,Quantity,Condition\nMain,Bolt,1,Excellent", {
    cardmarketConditions: true,
  });
  assert.deepEqual([dragonShield.rows[0].condition, dragonShield.rows[0].cardmarketCondition], ["LP", "EX"]);
});

test("cardmarket conditions: generic files follow the organization's scale", () => {
  const csv = "Name,Quantity,Condition\nBolt,1,LP";
  assert.deepEqual(
    [parseCollectionCsv(csv, { cardmarketConditions: true }).rows[0].condition],
    ["LP"],
  );
  const cardmarketRow = parseCollectionCsv(csv, { cardmarketConditions: true, conditionScale: "cardmarket" }).rows[0];
  assert.deepEqual([cardmarketRow.condition, cardmarketRow.cardmarketCondition], ["MP", "LP"]);
  const usCode = parseCollectionCsv("Name,Quantity,Condition\nBolt,1,DMG", {
    cardmarketConditions: true,
    conditionScale: "cardmarket",
  }).rows[0];
  assert.deepEqual([usCode.condition, usCode.cardmarketCondition], ["DMG", undefined]);
});

test("cardmarket conditions: change history keeps the two LP grades apart", () => {
  assert.equal(conditionActivityValue({ condition: "MP", cardmarketCondition: "LP" }), "cardmarket:LP");
  assert.equal(conditionActivityValue({ condition: "LP", cardmarketCondition: null }), "LP");
  assert.deepEqual(conditionFieldsOfActivityValue("cardmarket:LP"), { condition: "MP", cardmarketCondition: "LP" });
  assert.deepEqual(conditionFieldsOfActivityValue("LP"), { condition: "LP", cardmarketCondition: null });
  assert.equal(conditionFieldsOfActivityValue("cardmarket:DMG"), null);
});

test("stored scan settings keep a Cardmarket grade only when it matches the US grade", () => {
  assert.deepEqual(
    parsePersistedScanSettings(JSON.stringify({ condition: "MP", cardmarketCondition: "LP" })),
    { ...DEFAULT_PERSISTED_SCAN_SETTINGS, condition: "MP", cardmarketCondition: "LP" },
  );
  assert.deepEqual(
    parsePersistedScanSettings(JSON.stringify({ condition: "LP", cardmarketCondition: "LP" })),
    { ...DEFAULT_PERSISTED_SCAN_SETTINGS, condition: "LP" },
  );
});

test("a Pi run starts without a Cardmarket grade", () => {
  assert.equal(raspberryPiRunFormSchema.safeParse({ collectionGuid: "c", condition: "MP", autoFeed: true }).success, true);
  assert.equal(
    raspberryPiRunFormSchema.safeParse({ collectionGuid: "c", condition: "MP", cardmarketCondition: "GD", autoFeed: true })
      .success,
    true,
  );
});

test("an explicit empty Cardmarket grade without a condition clears the stored grade", () => {
  assert.deepEqual(
    resolveCardConditionWrite({ cardmarketCondition: null }, { condition: "MP", cardmarketCondition: "LP" }, true),
    { condition: "MP", cardmarketCondition: null },
  );
  assert.equal(resolveCardConditionWrite({ cardmarketCondition: null }, { condition: "MP", cardmarketCondition: null }, true), undefined);
  assert.equal(resolveCardConditionWrite({ cardmarketCondition: null }, { condition: "MP", cardmarketCondition: "LP" }, false), undefined);
});

test("cardmarket conditions: condition pricing rows name the grades each US grade covers", () => {
  const labels = { tcgplayer: (condition: string) => `us:${condition}`, cardmarket: (grade: string) => grade };
  assert.deepEqual(
    CARD_CONDITIONS.map((condition) => conditionMultiplierLabel(condition, "cardmarket", labels)),
    ["MT, NM", "EX", "GD, LP", "PL", "PO"],
  );
  assert.deepEqual(
    CARD_CONDITIONS.map((condition) => conditionMultiplierLabel(condition, "tcgplayer", labels)),
    ["us:NM", "us:LP", "us:MP", "us:HP", "us:DMG"],
  );
});
