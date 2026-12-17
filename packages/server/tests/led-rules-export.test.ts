import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildLedRulesExport,
  parseLedRulesExport,
  planLedRulesImport,
  serializeLedRulesExport,
  type LedRule,
} from "@magic-vault/shared";

const steps: LedRule["steps"] = [{ leds: [0, 1], color: "red", effect: "blink", durationMs: 1_000 }];

const eventRule: LedRule = {
  guid: "event-guid",
  name: "No match",
  position: 0,
  isEnabled: true,
  trigger: "event",
  gameGuid: null,
  event: "noMatch",
  rules: null,
  steps,
};

const cardRule: LedRule = {
  guid: "card-guid",
  name: "Mythics",
  position: 1,
  isEnabled: false,
  trigger: "card",
  gameGuid: "11111111-1111-4111-8111-111111111111",
  event: null,
  rules: {
    id: "root",
    combinator: "and",
    conditions: [{ id: "c1", field: "rarity", operator: "equals", value: "mythic" }],
  },
  steps,
};

const soundOnlyRule: LedRule = { ...eventRule, guid: "sound-guid", steps: [], soundClipGuid: "clip" };

test("exports light rules only and round-trips through the file format", () => {
  const exported = buildLedRulesExport([eventRule, cardRule, soundOnlyRule], "mtg");
  assert.deepEqual(exported.rules.map((rule) => rule.name), ["No match", "Mythics"]);
  assert.deepEqual(parseLedRulesExport(serializeLedRulesExport(exported)), exported);
});

test("leaves card rules out when the export has no game", () => {
  const exported = buildLedRulesExport([eventRule, cardRule], null);
  assert.deepEqual(exported.rules.map((rule) => rule.trigger), ["event"]);
});

test("imports card rules only into the same game", () => {
  const exported = buildLedRulesExport([eventRule, cardRule], "mtg");
  const sameGame = planLedRulesImport(exported, "mtg", "22222222-2222-4222-8222-222222222222");
  assert.equal(sameGame.skippedCardRuleCount, 0);
  assert.equal(sameGame.inputs[1].gameGuid, "22222222-2222-4222-8222-222222222222");
  assert.equal(sameGame.inputs[0].gameGuid, null);

  const otherGame = planLedRulesImport(exported, "pokemon", "33333333-3333-4333-8333-333333333333");
  assert.deepEqual(otherGame.inputs.map((input) => input.trigger), ["event"]);
  assert.equal(otherGame.skippedCardRuleCount, 1);
});

test("rejects files that are not light rules", () => {
  assert.throws(() => parseLedRulesExport("{}"));
  assert.throws(() => parseLedRulesExport(JSON.stringify({ formatVersion: 1, gameKey: null, rules: [{ ...eventRule, steps: [] }] })));
});
