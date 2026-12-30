import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildFieldDefinition,
  buildGamesExport,
  gameInputFromExport,
  offeredRuleFields,
  parseGamesExport,
  SCAN_RULE_MARKET_VALUE_EUR_FIELD,
  SCAN_RULE_MARKET_VALUE_USD_FIELD,
  storableDeprecatedDefaultFields,
  withDeprecatedDefaultRuleFields,
  withScanRuleFields,
  type Game,
} from "@magic-vault/shared";

const ownPriceField = buildFieldDefinition({ field: "usd", label: "Price", type: "numeric", path: "prices.usd" });

test("only known default fields are stored, once each", () => {
  assert.deepEqual(
    storableDeprecatedDefaultFields([SCAN_RULE_MARKET_VALUE_EUR_FIELD, "usd", 3, SCAN_RULE_MARKET_VALUE_EUR_FIELD]),
    [SCAN_RULE_MARKET_VALUE_EUR_FIELD],
  );
  assert.deepEqual(storableDeprecatedDefaultFields(null), []);
});

test("a deprecated default field is hidden from new rules but kept for a rule already using it", () => {
  const fields = withDeprecatedDefaultRuleFields(withScanRuleFields([ownPriceField], [], "mtg"), [
    SCAN_RULE_MARKET_VALUE_EUR_FIELD,
  ]);
  const offered = offeredRuleFields(fields).map((field) => field.field);
  assert.ok(!offered.includes(SCAN_RULE_MARKET_VALUE_EUR_FIELD));
  assert.ok(offered.includes(SCAN_RULE_MARKET_VALUE_USD_FIELD));
  assert.ok(offered.includes("usd"));
  assert.ok(offeredRuleFields(fields, SCAN_RULE_MARKET_VALUE_EUR_FIELD).some((field) => field.field === SCAN_RULE_MARKET_VALUE_EUR_FIELD));
});

test("a game field sharing a default field key is never marked as the default field", () => {
  const ownEur = buildFieldDefinition({ field: SCAN_RULE_MARKET_VALUE_EUR_FIELD, label: "EUR", type: "numeric", path: "prices.eur" });
  const fields = withDeprecatedDefaultRuleFields(withScanRuleFields([ownEur], [], "mtg"), [SCAN_RULE_MARKET_VALUE_EUR_FIELD]);
  assert.equal(fields.find((field) => field.field === SCAN_RULE_MARKET_VALUE_EUR_FIELD)?.isDeprecated, undefined);
});

test("deprecated default fields travel through a games export and import", () => {
  const game: Game = {
    guid: "g",
    key: "mtg",
    name: "Magic",
    isActive: true,
    fieldDefinitions: [ownPriceField],
    foilTypes: [],
    apiDocsUrl: null,
    cardThickness: null,
    deprecatedDefaultFields: [SCAN_RULE_MARKET_VALUE_EUR_FIELD],
    createdAt: new Date(0),
    updatedAt: new Date(0),
  };
  const [exported] = parseGamesExport(JSON.stringify(buildGamesExport([game]))).games;
  assert.deepEqual(gameInputFromExport(exported).deprecatedDefaultFields, [SCAN_RULE_MARKET_VALUE_EUR_FIELD]);
  const [plain] = parseGamesExport(JSON.stringify(buildGamesExport([{ ...game, deprecatedDefaultFields: undefined }]))).games;
  assert.equal("deprecatedDefaultFields" in gameInputFromExport(plain), false);
});
