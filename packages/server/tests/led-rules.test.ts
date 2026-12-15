import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LED_RULE_COLOR_SWATCHES,
  ledEffectCommand,
  ledPixelPresetOf,
  ledPixelsForPreset,
  ledSequenceFrameAt,
  ledPixelMask,
  ledRuleFlash,
  ledRuleFormSchema,
  playSorterLedFlash,
  selectCardLedRule,
  selectEventLedRule,
  selectCardRuleSound,
  selectEventRuleSound,
  isEventLedRuleShadowed,
  type FieldMeta,
  type LedRule,
  type PlayingCard,
  type SorterIdleCommandLink,
} from "@magic-vault/shared";

const fields: FieldMeta[] = [{ field: "rarity", label: "Rarity", type: "string", path: "rarity", operators: [] } as FieldMeta];

function rule(overrides: Partial<LedRule>): LedRule {
  return {
    guid: "rule",
    name: "Rule",
    position: 0,
    isEnabled: true,
    trigger: "card",
    gameGuid: "game",
    event: null,
    rules: {
      id: "root",
      combinator: "and",
      conditions: [{ id: "c", field: "rarity", operator: "equals", value: "mythic" }],
    } as LedRule["rules"],
    steps: [{ leds: [0, 1, 2, 3, 4, 5, 6, 7], color: "red", effect: "blink", durationMs: 1500 }],
    ...overrides,
  };
}

test("the first enabled card rule for the game that matches lights the LEDs", () => {
  const mythic = { rarity: "mythic" } as unknown as PlayingCard;
  const common = { rarity: "common" } as unknown as PlayingCard;
  const rules = [
    rule({ guid: "off", isEnabled: false }),
    rule({ guid: "other-game", gameGuid: "other" }),
    rule({ guid: "match" }),
  ];
  assert.equal(selectCardLedRule(mythic, rules, "game", fields)?.guid, "match");
  assert.equal(selectCardLedRule(common, rules, "game", fields), null);
});

test("event rules match only their own event", () => {
  const rules = [
    rule({ guid: "card" }),
    rule({ guid: "empty", trigger: "event", event: "hopperEmpty", gameGuid: null, rules: null }),
  ];
  assert.equal(selectEventLedRule("hopperEmpty", rules)?.guid, "empty");
  assert.equal(selectEventLedRule("noMatch", rules), null);
});

test("a flash packs every step into one ledEffect command", () => {
  const steps: LedRule["steps"] = [
    { leds: [0, 1, 2, 3], color: "green", effect: "solid", durationMs: 1500 },
    { leds: [7, 4, 5, 6], color: "blue", effect: "fade", durationMs: 1000 },
    { leds: [0, 7], color: "white", effect: "pulse", durationMs: 100 },
  ];
  assert.deepEqual(ledEffectCommand(ledRuleFlash(rule({ steps }), 300)), {
    ledEffect: {
      brightness: 255,
      steps: "000f000ff000005dc" + "00f030000ff0003e8" + "00812000000ff0064",
    },
  });
});

test("the LED mask ignores pixels the board doesn't have", () => {
  assert.equal(ledPixelMask([0, 3, 7, 8, 15, -1, 2.5]), 0x89);
});

test("flashes are only sent to firmware with LED effects", async () => {
  const sent: object[] = [];
  const link: SorterIdleCommandLink = {
    runWhenIdle: (task) => task(),
    sendParsed: async (command) => {
      sent.push(command);
      return { status: "ok" };
    },
  };
  const flash = ledRuleFlash(rule({}), 128);
  assert.equal(await playSorterLedFlash(link, "2.14.2", flash), false);
  assert.equal(await playSorterLedFlash(link, "pi-0.4.0", flash), false);
  assert.equal(await playSorterLedFlash(link, "2.15.0", flash), true);
  assert.equal(sent.length, 1);
});

test("the rule form needs an event for event rules and conditions for card rules", () => {
  const base = {
    name: "Rule",
    isEnabled: true,
    steps: [{ leds: [0], color: "green", effect: "solid", durationMs: 1500 }],
    soundClipGuid: null,
    rules: { id: "root", combinator: "and", conditions: [] },
  };
  assert.equal(ledRuleFormSchema.safeParse({ ...base, trigger: "event", event: null }).success, false);
  assert.equal(ledRuleFormSchema.safeParse({ ...base, trigger: "event", event: "noMatch" }).success, true);
  assert.equal(ledRuleFormSchema.safeParse({ ...base, trigger: "card", event: null }).success, false);
});

test("the rule form needs LEDs in every step and at most 30 seconds in total", () => {
  const base = {
    name: "Rule",
    isEnabled: true,
    trigger: "event",
    event: "noMatch",
    soundClipGuid: null,
    rules: { id: "root", combinator: "and", conditions: [] },
  };
  const step = { leds: [0], color: "green", effect: "solid", durationMs: 10000 };
  assert.equal(ledRuleFormSchema.safeParse({ ...base, steps: [{ ...step, leds: [] }] }).success, false);
  assert.equal(ledRuleFormSchema.safeParse({ ...base, steps: [step, step, step] }).success, true);
  assert.equal(ledRuleFormSchema.safeParse({ ...base, steps: [step, step, step, { ...step, durationMs: 100 }] }).success, false);
  assert.equal(ledRuleFormSchema.safeParse({ ...base, steps: [] }).success, false);
  assert.equal(ledRuleFormSchema.safeParse({ ...base, steps: [], soundClipGuid: "clip" }).success, true);
});

test("sounds and lights each play from the first matching rule that has them", () => {
  const mythic = { rarity: "mythic" } as unknown as PlayingCard;
  const rules = [
    rule({ guid: "sound-only", steps: [], soundClipGuid: "chime" }),
    rule({ guid: "lights-only" }),
    rule({ guid: "both", soundClipGuid: "bell" }),
  ];
  assert.equal(selectCardLedRule(mythic, rules, "game", fields)?.guid, "lights-only");
  assert.equal(selectCardRuleSound(mythic, rules, "game", fields), "chime");
  const eventRules = [
    rule({ guid: "lights", trigger: "event", event: "noMatch", gameGuid: null, rules: null }),
    rule({ guid: "sound", trigger: "event", event: "noMatch", gameGuid: null, rules: null, steps: [], soundClipGuid: "buzz" }),
  ];
  assert.equal(selectEventLedRule("noMatch", eventRules)?.guid, "lights");
  assert.equal(selectEventRuleSound("noMatch", eventRules), "buzz");
  assert.equal(selectEventRuleSound("duplicate", eventRules), null);
});

test("an event rule is shadowed only when rules above it already play everything it plays", () => {
  const event = { trigger: "event" as const, event: "noMatch" as const, gameGuid: null, rules: null };
  const lights = rule({ ...event, guid: "lights" });
  const sound = rule({ ...event, guid: "sound", steps: [], soundClipGuid: "buzz" });
  const both = rule({ ...event, guid: "both", soundClipGuid: "bell" });
  const isEnabled = (candidate: LedRule) => candidate.isEnabled;
  assert.equal(isEventLedRuleShadowed(lights, [lights, sound, both], isEnabled), false);
  assert.equal(isEventLedRuleShadowed(sound, [lights, sound, both], isEnabled), false);
  assert.equal(isEventLedRuleShadowed(both, [lights, sound, both], isEnabled), true);
  assert.equal(isEventLedRuleShadowed(both, [lights, both], isEnabled), false);
  assert.equal(isEventLedRuleShadowed(both, [lights, sound, both], (candidate) => candidate.guid !== "sound"), false);
});

test("LED selections map to the matching preset, anything else is custom", () => {
  assert.equal(ledPixelPresetOf([7, 0, 1, 2, 3, 4, 5, 6]), "all");
  assert.equal(ledPixelPresetOf([0, 1]), "custom");
  assert.deepEqual(ledPixelsForPreset("all"), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(ledPixelsForPreset("custom"), []);
});

test("the on-screen preview follows the steps the way the firmware plays them", () => {
  const steps: LedRule["steps"] = [
    { leds: [0], color: "red", effect: "blink", durationMs: 1000 },
    { leds: [0, 1], color: "blue", effect: "fade", durationMs: 1000 },
  ];
  const blinkOn = ledSequenceFrameAt(steps, 100);
  assert.equal(blinkOn.stepIndex, 0);
  assert.deepEqual(blinkOn.pixels[0], { color: LED_RULE_COLOR_SWATCHES.red, intensity: 1 });
  assert.equal(blinkOn.pixels[1], null);
  assert.equal(ledSequenceFrameAt(steps, 300).pixels[0]?.intensity, 0);
  const halfFaded = ledSequenceFrameAt(steps, 1500);
  assert.equal(halfFaded.stepIndex, 1);
  assert.notEqual(halfFaded.pixels[0]?.color, LED_RULE_COLOR_SWATCHES.blue);
  assert.equal(ledSequenceFrameAt(steps, 1500, false).pixels[0]?.color, LED_RULE_COLOR_SWATCHES.blue);
  assert.equal(ledSequenceFrameAt(steps, 2000).stepIndex, null);
});
