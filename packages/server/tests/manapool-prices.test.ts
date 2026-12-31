import assert from "node:assert/strict";
import { test } from "node:test";
import { cardPriceFor, type PlayingCard } from "@magic-vault/shared";
import { withManapoolPrices } from "../src/lib/card-search/manapool-prices";
import { purchaseLinksForTokenBack } from "../src/lib/card-search/purchase-links";
import type { CardSearchAdapter } from "../src/lib/interfaces/card-search";
import type { ManapoolPriceRow } from "../src/lib/interfaces/manapool-prices";

function manapoolRow(overrides: Partial<ManapoolPriceRow>): ManapoolPriceRow {
  return {
    manapoolCardId: "row",
    scryfallId: null,
    tcgplayerProductId: null,
    market: null,
    marketFoil: null,
    url: null,
    updatedAt: new Date(0),
    ...overrides,
  };
}

const token = {
  id: "soldier",
  name: "Soldier",
  price: 1,
  tokenBacks: [
    { name: "Spirit", tcgplayerProductId: 501 },
    { name: "Zombie", tcgplayerProductId: 502 },
    { name: "Goblin", tcgplayerProductId: 503 },
  ],
  stampPrices: { Spirit: { price: 0.5 } },
} as unknown as PlayingCard;

const pairingRows = new Map([
  [501, [manapoolRow({ tcgplayerProductId: 501, market: 0.4, marketFoil: 2, url: "https://manapool.com/card/spirit" })]],
  [502, [manapoolRow({ manapoolCardId: "a", tcgplayerProductId: 502, market: 1 }), manapoolRow({ manapoolCardId: "b", tcgplayerProductId: 502, market: 3 })]],
]);

test("a token copy takes the Mana Pool price of the pair its chosen back makes", () => {
  const priced = withManapoolPrices(token, [], pairingRows);
  const priceWithBack = (stamp: string | null, isFoil = false) =>
    cardPriceFor(priced, { isFoil, foilType: null, stamp }, "manapool");
  assert.equal(priceWithBack("Spirit"), 0.4);
  assert.equal(priceWithBack("Spirit", true), 2);
  assert.equal(priceWithBack("Zombie"), null);
  assert.equal(priceWithBack("Goblin"), null);
  assert.equal(priceWithBack(null), null);
  assert.equal(cardPriceFor(priced, { isFoil: false, foilType: null, stamp: "Spirit" }, "tcgplayer"), 0.5);
});

test("a card's own Mana Pool price comes only from its single Scryfall row", () => {
  const card = { id: "bolt", name: "Bolt" } as PlayingCard;
  const priced = withManapoolPrices(card, [manapoolRow({ market: 2, marketFoil: 6, url: "https://manapool.com/card/bolt" })], new Map());
  assert.deepEqual([priced.priceManapool, priced.priceManapoolFoil, priced.manapoolUrl], [2, 6, "https://manapool.com/card/bolt"]);
  const shared = withManapoolPrices(card, [manapoolRow({ market: 2 }), manapoolRow({ market: 3 })], new Map());
  assert.equal(shared.priceManapool, undefined);
  assert.deepEqual(withManapoolPrices(card, [], new Map()), card);
});

test("a token back links to its pair's Mana Pool page", () => {
  const priced = withManapoolPrices(token, [], pairingRows);
  const links = purchaseLinksForTokenBack({} as CardSearchAdapter, priced, { name: "Spirit", tcgplayerProductId: 501 });
  assert.equal(links.manapool, "https://manapool.com/card/spirit");
  const unpriced = purchaseLinksForTokenBack({} as CardSearchAdapter, priced, { name: "Zombie", tcgplayerProductId: 502 });
  assert.equal(unpriced.manapool, undefined);
});
