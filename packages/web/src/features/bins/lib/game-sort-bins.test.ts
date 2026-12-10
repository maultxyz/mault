import {
  gameSortBinGameKey,
  gameSortBinRules,
  gameSortMatchGameKeys,
  presetMatchedGameOptions,
  SCAN_RULE_GAME_FIELD,
  withScanRuleFields,
  type BinSet,
} from "@magic-vault/shared";
import { describe, expect, it } from "vitest";

let nextId = 0;
const newId = () => `id-${nextId++}`;

describe("game sort bins", () => {
  it("round-trips a bin's game through its rules", () => {
    expect(gameSortBinGameKey(gameSortBinRules("pokemon", newId))).toBe("pokemon");
    expect(gameSortBinGameKey(gameSortBinRules(null, newId))).toBeNull();
  });

  it("lists each assigned game once", () => {
    const rules = ["mtg", null, "pokemon", "mtg"].map((gameKey) => gameSortBinRules(gameKey, newId));
    expect(gameSortMatchGameKeys(rules)).toEqual(["mtg", "pokemon"]);
  });

  it("offers the game rule field for a preset without a game, even with one assigned game", () => {
    const preset = { game: null, matchGameKeys: ["lorcana"] } as unknown as BinSet;
    const options = presetMatchedGameOptions(preset, [{ key: "lorcana", name: "Lorcana" }]);
    expect(options).toEqual([{ value: "lorcana", label: "Lorcana" }]);
    const fields = withScanRuleFields([], [], null, undefined, options);
    expect(fields.some((field) => field.field === SCAN_RULE_GAME_FIELD)).toBe(true);
  });
});
