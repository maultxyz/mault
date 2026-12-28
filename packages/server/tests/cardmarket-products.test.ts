import assert from "node:assert/strict";
import { test } from "node:test";
import type { SyncSourceCard } from "../src/lib/interfaces/card-search";
import { correctCardmarketProducts } from "../src/lib/tcgtracking/cardmarket-products";

const products = [
  { idProduct: 1, name: "Shelmet [Shell Smack]", idExpansion: 7, idMetacard: 1 },
  { idProduct: 2, name: "Accelgor [Poisonous Ploy]", idExpansion: 7, idMetacard: 2 },
  { idProduct: 3, name: "Pikachu [Gnaw]", idExpansion: 7, idMetacard: 3 },
];

const card = (id: string, name: string, data: object): SyncSourceCard => ({
  id,
  name,
  setCode: "sv9",
  data: JSON.stringify(data),
});

test("swapped products are put back in catalog entries and in linked source cards", async (context) => {
  context.mock.method(globalThis, "fetch", async () => Response.json({ products }));
  const cards = [
    card("entry", "Shelmet", { product: { id: 11, cardmarket_id: 2 }, set: { id: 1 } }),
    card("linked", "Accelgor", { tcgtrackingCardmarketId: 1 }),
    card("source", "Pikachu", { pricing: {} }),
    card("other", "Snorlax", { pricing: {} }),
  ];
  await correctCardmarketProducts(cards, 6, () => {}, undefined, (index) => (index >= 2 ? 3 : null));

  const [entry, linked, source, other] = cards.map(({ data }) => JSON.parse(data));
  assert.deepEqual(entry.product, { id: 11, cardmarket_id: 1 });
  assert.equal(linked.tcgtrackingCardmarketId, 2);
  assert.deepEqual(source, { pricing: {} });
  assert.equal(other.tcgtrackingCardmarketId, 0);
});
