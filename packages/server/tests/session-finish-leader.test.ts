import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardIsKnownToLackFinish,
  resolveCardSearchMatches,
  withSessionFinishLeader,
  type CardSearchResult,
  type PlayingCard,
} from "@magic-vault/shared";
import { pokemonListsOnlyNonFoilPrinting } from "../src/lib/adapters/pokemon/finishes";

function card(id: string, name: string, finishes: Partial<PlayingCard> = {}): PlayingCard {
  return {
    id,
    name,
    set: "bw7",
    setName: "Boundaries Crossed",
    collectorNumber: "31",
    image: null,
    price: null,
    priceFoil: null,
    ...finishes,
  } as PlayingCard;
}

const nonHoloDeckExclusive = card("tcgp-123456", "Blastoise (Non-Holo)", {
  hasNoFoilPrinting: true,
});
const regularHolo = card("bw7-31", "Blastoise", { foilTypes: ["Holo", "Reverse Holo"] });

test("a Holo session swaps a non-holo leader for a close same-card printing that comes in holo", () => {
  assert.deepEqual(
    withSessionFinishLeader([nonHoloDeckExclusive, regularHolo], "Holo").map((c) => c.id),
    ["bw7-31", "tcgp-123456"],
  );
  assert.deepEqual(
    withSessionFinishLeader([nonHoloDeckExclusive, regularHolo], "Holo (Cosmos)").map((c) => c.id),
    ["bw7-31", "tcgp-123456"],
  );
});

test("the leader stays without a session finish or when nothing close comes in it", () => {
  const cards = [nonHoloDeckExclusive, regularHolo];
  assert.equal(withSessionFinishLeader(cards, null), cards);
  const otherCard = card("bw7-30", "Wartortle", { foilTypes: ["Holo"] });
  assert.deepEqual(
    withSessionFinishLeader([nonHoloDeckExclusive, otherCard], "Holo").map((c) => c.id),
    ["tcgp-123456", "bw7-30"],
  );
});

test("a leader with unknown finishes is never replaced", () => {
  const cosmosDeckExclusive = card("tcgp-117600", "Electivire (Cosmos Holo)");
  const regular = card("dp7-25", "Electivire", { foilTypes: ["Holo"] });
  assert.equal(cardIsKnownToLackFinish(cosmosDeckExclusive, "Holo"), false);
  assert.deepEqual(
    withSessionFinishLeader([cosmosDeckExclusive, regular], "Holo").map((c) => c.id),
    ["tcgp-117600", "dp7-25"],
  );
});

test("a replacement must list the finish, not just lack finish data", () => {
  const reverseOnly = card("bw7-31r", "Blastoise", { foilTypes: ["Reverse Holo"] });
  const unknown = card("tcgp-1", "Blastoise (Deck Exclusive)");
  assert.deepEqual(
    withSessionFinishLeader([reverseOnly, unknown], "Holo").map((c) => c.id),
    ["bw7-31r", "tcgp-1"],
  );
});

test("resolving search matches applies the session finish", async () => {
  const result = {
    success: true,
    message: "",
    data: [
      { id: "a", cardId: "tcgp-123456", distance: 0.1, confidence: 0.5, card: nonHoloDeckExclusive },
      { id: "b", cardId: "bw7-31", distance: 0.11, confidence: 0.5, card: regularHolo },
    ],
  } as unknown as CardSearchResult;
  const resolved = await resolveCardSearchMatches(result, async () => null, "Holo");
  assert.equal(resolved.card?.id, "bw7-31");
  assert.deepEqual(resolved.alternativeMatches.map((c) => c.id), ["tcgp-123456"]);
  const unchanged = await resolveCardSearchMatches(result, async () => null);
  assert.equal(unchanged.card?.id, "tcgp-123456");
});

test("only Pokémon products TCGplayer tags Non-Holo are known to have no holo printing", () => {
  const fallback = (name: string) => ({ source: "tcgtracking", product: { id: 1, name } });
  assert.equal(pokemonListsOnlyNonFoilPrinting(fallback("Blastoise - 31/149 (Non-Holo)") as never), true);
  assert.equal(pokemonListsOnlyNonFoilPrinting(fallback("Electivire - 25/132 (Cosmos Holo)") as never), false);
  assert.equal(pokemonListsOnlyNonFoilPrinting({ name: "Blastoise (Non-Holo)" } as never), false);
  assert.equal(pokemonListsOnlyNonFoilPrinting(undefined), false);
});
