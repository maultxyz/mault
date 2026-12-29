import assert from "node:assert/strict";
import { test } from "node:test";
import {
  foilLightingSettingsByGameKeySchema,
  foilLightingSettingsForGame,
  type FoilLightingDetectionSettings,
} from "@magic-vault/shared";

const generic: FoilLightingDetectionSettings = {
  litLedKeys: ["led1", "led5"],
  colorShiftThreshold: 0.02,
};
const pokemon: FoilLightingDetectionSettings = { ...generic, colorShiftThreshold: 0.01 };
const sorter = {
  foilLightingSettings: generic,
  foilLightingSettingsByGameKey: { pokemon },
};

test("a game's own settings win and every other game uses the generic ones", () => {
  assert.equal(foilLightingSettingsForGame(sorter, "pokemon"), pokemon);
  assert.equal(foilLightingSettingsForGame(sorter, "mtg"), generic);
  assert.equal(foilLightingSettingsForGame(sorter, null), generic);
  assert.equal(foilLightingSettingsForGame(sorter, "constructor"), generic);
  assert.equal(foilLightingSettingsForGame({ foilLightingSettings: generic }, "pokemon"), generic);
});

test("a game without settings has none when there are no generic ones", () => {
  const onlyPokemon = { ...sorter, foilLightingSettings: null };
  assert.equal(foilLightingSettingsForGame(onlyPokemon, "mtg"), null);
  assert.equal(foilLightingSettingsForGame(onlyPokemon, "pokemon"), pokemon);
  assert.equal(foilLightingSettingsForGame(undefined, "pokemon"), null);
});

test("per-game settings are validated like the generic ones", () => {
  assert.equal(foilLightingSettingsByGameKeySchema.safeParse({}).success, true);
  assert.equal(foilLightingSettingsByGameKeySchema.safeParse({ pokemon }).success, true);
  assert.equal(
    foilLightingSettingsByGameKeySchema.safeParse({ pokemon: { ...pokemon, litLedKeys: [] } }).success,
    false,
  );
  assert.equal(foilLightingSettingsByGameKeySchema.safeParse({ "": pokemon }).success, false);
});
