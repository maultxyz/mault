import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { db } from "../src/db";
import { mergeTcgtrackingCatalog } from "../src/lib/tcgtracking/merge";
import type { SyncSourceCard } from "../src/lib/interfaces/card-search";
import type { TcgtrackingCatalogEntry } from "../src/lib/interfaces/tcgtracking";

function entry(id: number, name: string, number: string, extra = {}): TcgtrackingCatalogEntry {
  return {
    product: { id, name, number, rarity: null, ext_data: null, image_url: null, ...extra },
    set: { id: 1, name: "Test Set", abbreviation: "test", published_on: new Date().toISOString() },
  };
}

function source(id: string, raw: object): SyncSourceCard {
  return { id, name: id, setCode: "test", imageUrl: `https://example.test/${id}.jpg`, data: JSON.stringify(raw) };
}

function mtg(id: string, number = "1", extra = {}): SyncSourceCard {
  return source(id, { id, name: `Card ${number}`, set: "test", set_name: "Test Set", collector_number: number, prices: {}, ...extra });
}

async function merge(context: TestContext, game: string, cards: SyncSourceCard[], entries: TcgtrackingCatalogEntry[], stored: object[] = []) {
  context.mock.method(db, "select", () => ({ from: () => ({ where: async () => stored }) }));
  context.mock.method(globalThis, "fetch", async (url: string | URL | Request) => {
    const path = String(url);
    const sets = [...new Map(entries.map(({ set }) => [set.id, set])).values()];
    const productsOf = (setId: number) => entries.filter(({ set }) => set.id === setId).map(({ product }) => product);
    if (path.endsWith("/sets")) return Response.json({ sets: sets.map((set) => ({ ...set, product_count: productsOf(set.id).length })) });
    const setId = Number(path.match(/\/sets\/(\d+)\/cards$/)?.[1]);
    if (setId) return Response.json({ products: productsOf(setId) });
    if (path.includes("/productList/")) return Response.json({ products: [] });
    throw new Error(`Unexpected network request: ${path}`);
  });
  return mergeTcgtrackingCatalog(game, cards, "en", () => {});
}

if (process.env.MAULT_MERGE_HEAP_FIXTURE === "1") {
  test("large raw catalog merges within a bounded heap", async (context) => {
    const cards: SyncSourceCard[] = [];
    const entries: TcgtrackingCatalogEntry[] = [];
    const payload = Array.from({ length: 200 }, (_, index) => ({
      source: `https://example.test/ruling/${index}`,
      text: `${index}: ${"A realistic extended ruling describing card interactions. ".repeat(2)}`,
    }));
    for (let index = 0; index < 2600; index++) {
      cards.push(mtg(`large-${index}`, String(index), { rulings: payload }));
      entries.push(entry(index + 1, `Card ${index}`, String(index), { scryfall_id: `large-${index}` }));
    }
    const result = await merge(context, "mtg", cards, entries);
    assert.equal(result.length, 2600);
    assert.equal(JSON.parse(result[2599].data).tcgtrackingProductId, 2600);
    assert.equal(JSON.parse(result[0].data).rulings.length, 200);
  });
} else {
  test("MTG links direct and existing IDs in order without claiming a product twice", async (context) => {
    const cards = [mtg("direct"), mtg("existing", "2", { tcgplayer_id: 12 }), mtg("duplicate", "3", { tcgplayer_id: 12 }), source("invalid", {})];
    const result = await merge(context, "mtg", cards, [entry(11, "Card 1", "1", { scryfall_id: "direct" }), entry(12, "Card 2", "2")]);
    assert.equal(result, cards);
    assert.deepEqual(result.map(({ id }) => id), ["direct", "existing", "duplicate", "invalid"]);
    assert.equal(JSON.parse(result[0].data).tcgtrackingProductId, 11);
    assert.equal(JSON.parse(result[1].data).tcgtrackingProductId, 12);
    assert.equal(JSON.parse(result[2].data).tcgtrackingProductId, undefined);
    assert.equal(result[3].data, "{}");
  });

  test("set alignment adds missing cards and supersedes stored fallback cards", async (context) => {
    const cards = [1, 2, 3].map((number) => source(String(number), {
      id: String(number), name: `Card ${number}`, set: { code: "test", name: "Test Set" }, collector_number: String(number), type: [],
    }));
    const entries = [1, 2, 3, 4].map((number) => entry(number, `Card ${number}`, String(number)));
    const result = await merge(context, "lorcana", cards, entries, [{ cardId: "tcgp-1", data: { source: "tcgtracking", product: entries[0].product, tcgtrackingSet: entries[0].set } }]);
    assert.deepEqual(result.map(({ id }) => id), ["1", "2", "3", "tcgp-4", "tcgp-1"]);
    assert.equal(JSON.parse(result[3].data).primarySetCode, "test");
    assert.equal(JSON.parse(result[4].data).supersededByCardId, "1");
  });

  test("Pokémon adds every TCGplayer printing TCGdex lacks as its own card", async (context) => {
    const baseSet = { id: 1, name: "Base Set", abbreviation: "BS", published_on: "1999-01-09" };
    const prizePack = { id: 2, name: "Prize Pack Series Cards", abbreviation: null, published_on: "2022-11-30" };
    const inSet = (set: typeof baseSet | typeof prizePack, id: number, name: string, number: string | null, extra = {}) =>
      ({ ...entry(id, name, "", extra), product: { ...entry(id, name, "", extra).product, number }, set });
    const pokemon = (localId: string, name: string, extra = {}) =>
      source(`base1-${localId}`, { id: `base1-${localId}`, localId, name, set: { id: "base1", name: "Base Set" }, ...extra });
    const cards = [
      pokemon("4", "Charizard"),
      pokemon("58", "Pikachu"),
      pokemon("2", "Blastoise", { variants_detailed: [{ type: "holo", stamp: ["1st-edition"], thirdParty: { tcgplayer: 105 } }] }),
    ];
    const result = await merge(context, "pokemon", cards, [
      inSet(baseSet, 101, "Charizard", "4/102"),
      inSet(baseSet, 102, "Pikachu", "58/102"),
      inSet(baseSet, 103, "Pikachu (Red Cheeks)", "58/102"),
      inSet(baseSet, 104, "Blastoise", "2/102"),
      inSet(baseSet, 105, "Blastoise (1st Edition)", "2/102"),
      inSet(prizePack, 201, "Charizard - 4/102", "4/102"),
      inSet(prizePack, 202, "Water Energy (Prize Pack Series 3)", null),
      inSet(prizePack, 203, "Code Card - Prize Pack Series Three", null, { rarity: "Code Card" }),
      inSet(prizePack, 204, "Greninja V-UNION [Set of 4]", null),
    ]);
    assert.deepEqual(
      result.slice(0, 3).map((card) => JSON.parse(card.data).tcgtrackingProductId),
      [101, 102, 104],
    );
    const fallbacks = result.slice(3);
    assert.deepEqual(fallbacks.map(({ id, name }) => [id, name]), [
      ["tcgp-103", "Pikachu (Red Cheeks)"],
      ["tcgp-201", "Charizard"],
      ["tcgp-202", "Water Energy (Prize Pack Series 3)"],
    ]);
    assert.equal(fallbacks[0].setCode, "base1");
    assert.equal(fallbacks[1].setCode, "2");
    assert.equal(JSON.parse(fallbacks[1].data).name, "Charizard");
  });

  test("Gundam parallel matching still reads raw rarity and card number", async (context) => {
    const cards = [source("GD01-001", { card_number: "GD01-001", name: "Pilot", rarity: "R" }), source("parallel", { product_id: "parallel", card_number: "GD01-001", name: "Pilot", rarity: "R+" })];
    const result = await merge(context, "gundam", cards, [entry(21, "Pilot", "GD01-001", { rarity: "R" }), entry(22, "Pilot (R+)", "GD01-001", { rarity: "R+" })]);
    assert.equal(JSON.parse(result[0].data).tcgtrackingProductId, 21);
    assert.equal(JSON.parse(result[1].data).tcgtrackingProductId, 22);
  });

  test("Sorcery artwork keys and foil sibling mapping survive compact summaries", async (context) => {
    const cards = [source("artwork", { name: "Avatar", engine: { rarity: "Unique", subtypes: [], type: "Avatar", elements: [] }, printings: [{ slug: "artwork", set: { code: "test", name: "Test Set" }, meta: { product: "Booster", finish: "Standard" } }] })];
    const result = await merge(context, "sorcery", cards, [entry(31, "Avatar", "1"), entry(32, "Avatar (Foil)", "1")]);
    assert.equal(JSON.parse(result[0].data).tcgtrackingProductId, 31);
    assert.deepEqual(JSON.parse(result[0].data).tcgtrackingFinishProducts, [{ foilType: "Foil", productId: 32 }]);
  });

  test("MTG keeps Scryfall's product over a foil product sharing its Scryfall id and never guesses a token's back", async (context) => {
    const cards = [mtg("foot", "1", { tcgplayer_id: 21 }), mtg("bird", "2"), mtg("clue", "3")];
    const result = await merge(context, "mtg", cards, [
      entry(21, "Card 1", "1", { scryfall_id: "foot" }),
      entry(22, "Card 1 (Surge Foil)", "1", { scryfall_id: "foot" }),
      entry(23, "Card 2 // Food Double-Sided Token", "2", { scryfall_id: "bird" }),
      entry(24, "Card 2 // Rat Double-Sided Token", "2", { scryfall_id: "bird" }),
      entry(25, "Clue // Treasure Double-Sided Token (Surge Foil)", "3", { scryfall_id: "clue" }),
      entry(26, "Clue // Treasure Double-Sided Token", "3", { scryfall_id: "clue" }),
    ]);
    const [foot, bird, clue] = result.map(({ data }) => JSON.parse(data));
    assert.equal(foot.tcgtrackingProductId, 21);
    assert.deepEqual(foot.tcgtrackingFinishProducts, [{ foilType: "Surge", productId: 22 }]);
    assert.equal(bird.tcgtrackingProductId, undefined);
    assert.equal(clue.tcgtrackingProductId, 26);
    assert.deepEqual(clue.tcgtrackingFinishProducts, [{ foilType: "Surge", productId: 25 }]);
  });

  const inNamedSet = (id: number, setId: number, setName: string, name: string, number: string) => ({
    ...entry(id, name, number),
    set: { id: setId, name: setName, abbreviation: `S${setId}`, published_on: new Date().toISOString() },
  });

  test("One Piece takes the product of the card's own set over its release event copy", async (context) => {
    const cards = [
      source("OP14-059", { card_image_id: "OP14-059", card_set_id: "OP14-059", card_name: "Please Take Me with You!!", set_id: "OP14", set_name: "The Azure Seas Seven" }),
    ];
    const result = await merge(context, "onepiece", cards, [
      inNamedSet(41, 41, "OP14-EB04: The Azure Sea's Seven", "Please Take Me with You!!", "OP14-059"),
      inNamedSet(42, 42, "OP14-EB04: The Azure Sea's Seven Release Event Cards", "Please Take Me with You!!", "OP14-059"),
    ]);
    assert.equal(JSON.parse(result[0].data).tcgtrackingProductId, 41);
  });

  test("editions of one set with the same names and numbers link to their own TCGplayer set", async (context) => {
    const editions = [["Alter Edition", "alter"], ["First Edition", "first"]];
    const numbers = [1, 2, 3, 4, 5];
    const cards = editions.flatMap(([edition, key]) =>
      numbers.map((number) =>
        source(`${key}-${number}`, {
          name: `Card ${number}`,
          slug: `card-${number}`,
          types: [],
          subtypes: [],
          classes: [],
          elements: [],
          editions: [{ slug: `${key}-${number}`, collector_number: String(number), rarity: 1, set: { name: `Dawn of Ashes ${edition}`, prefix: `DOA ${key}` } }],
        }),
      ),
    );
    const result = await merge(context, "grandarchive", cards, [
      ...numbers.map((number) => inNamedSet(50 + number, 51, "Dawn of Ashes Alter Edition", `Card ${number}`, String(number))),
      ...numbers.map((number) => inNamedSet(60 + number, 61, "Dawn of Ashes 1st Edition", `Card ${number}`, String(number))),
    ]);
    assert.deepEqual(
      result.map(({ data }) => JSON.parse(data).tcgtrackingProductId),
      [51, 52, 53, 54, 55, 61, 62, 63, 64, 65],
    );
  });

  test("a Riftbound card the source lists twice keeps the product and is superseded by the complete row", async (context) => {
    const riftbound = (id: string, riftboundId: string, tcgplayerId: string | null) =>
      source(id, { id, name: "Ol' Poro", riftbound_id: riftboundId, tcgplayer_id: tcgplayerId, collector_number: 29, set: { set_id: "VEN", label: "Vendetta" }, classification: { type: "Unit", rarity: "Common", domain: [] } });
    const result = await merge(
      context,
      "riftbound",
      [riftbound("old", "ven-029-166", null), riftbound("complete", "ven-029-166", "71"), riftbound("other", "ven-029a-166", null)],
      [inNamedSet(71, 71, "Vendetta", "Ol' Poro", "029/166")],
    );
    const [old, complete, other] = result.map(({ data }) => JSON.parse(data));
    assert.deepEqual([old.tcgtrackingProductId, old.supersededByCardId], [71, "complete"]);
    assert.deepEqual([complete.tcgtrackingProductId, complete.supersededByCardId], [71, undefined]);
    assert.deepEqual([other.tcgtrackingProductId, other.supersededByCardId], [undefined, undefined]);
  });

  test("catalog merge does not retain every parsed raw card under a constrained heap", () => {
    const child = spawnSync(process.execPath, ["--max-old-space-size=256", "--require", "tsx/cjs", fileURLToPath(import.meta.url)], {
      env: { ...process.env, NODE_TEST_CONTEXT: "", MAULT_MERGE_HEAP_FIXTURE: "1" }, encoding: "utf8", timeout: 60000,
    });
    assert.equal(child.status, 0, `${child.signal ?? ""}\n${child.stdout}\n${child.stderr}`);
  });
}
