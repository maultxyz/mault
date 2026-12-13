import assert from "node:assert/strict";
import { test } from "node:test";
import { pokemonFoilOnlyFoilType, pokemonFinishes } from "../src/lib/adapters/pokemon/finishes";
import { pokemonSyncSource } from "../src/lib/adapters/pokemon/sync";
import type { PokemonCardDetail } from "../src/lib/interfaces/pokemon";
import type { SyncSourceCard } from "../src/lib/interfaces/card-search";
import { withCanonicalValues } from "../src/lib/sync-job/canonical-data";

const germanCard: SyncSourceCard = {
  id: "sv01-198",
  name: "Knirps",
  setCode: "sv01",
  imageUrl: undefined,
  data: JSON.stringify({
    id: "sv01-198",
    name: "Knirps",
    variants_detailed: [
      { type: "Reverse", size: "Standard" },
      { type: "Normal", size: "Standard" },
    ],
  }),
};

const englishVariants = [
  { type: "reverse", size: "standard" },
  { type: "normal", size: "standard" },
];

test("translated Pokémon variants read as holo only without the English variants", () => {
  const raw = JSON.parse(germanCard.data) as PokemonCardDetail;
  assert.equal(pokemonFoilOnlyFoilType(raw, []), "Holo");
});

test("Pokémon syncs copy variants from the English card", () => {
  const keys = pokemonSyncSource.canonicalLanguageData!.keys;
  const merged = withCanonicalValues(germanCard, keys, { variants_detailed: englishVariants });
  const raw = JSON.parse(merged.data) as PokemonCardDetail;
  assert.equal(raw.name, "Knirps");
  assert.deepEqual(raw.variants_detailed, englishVariants);
  assert.equal(pokemonFoilOnlyFoilType(raw, []), undefined);
  assert.deepEqual(
    pokemonFinishes(raw).map((finish) => finish.foilType),
    ["Reverse Holo"],
  );
});

test("cards without an English twin keep their own data", () => {
  const keys = pokemonSyncSource.canonicalLanguageData!.keys;
  assert.equal(withCanonicalValues(germanCard, keys, undefined), germanCard);
  assert.equal(withCanonicalValues(germanCard, keys, { variants_detailed: null }), germanCard);
});
