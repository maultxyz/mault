import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { gzipSync } from "node:zlib";
import { scryfallSyncSource } from "../src/lib/adapters/scryfall/sync";
import { correctedCardmarketIds } from "../src/lib/cardmarket-links";

const products = [
  { idProduct: 360512, name: "Vivien Reid Emblem", idExpansion: 1835, idMetacard: 263658 },
  { idProduct: 359689, name: "Vivien Reid", idExpansion: 1835, idMetacard: 263135 },
  { idProduct: 795133, name: "Vivien Reid", idExpansion: 5852, idMetacard: 263135 },
  { idProduct: 795179, name: "Vivien Reid", idExpansion: 5931, idMetacard: 263135 },
  { idProduct: 795134, name: "Llanowar Elves", idExpansion: 5852, idMetacard: 1 },
  { idProduct: 795202, name: "Llanowar Elves", idExpansion: 5931, idMetacard: 1 },
  { idProduct: 290924, name: "Graf Rats / Chittering Host", idExpansion: 5852, idMetacard: 2 },
];

const vivien = { name: "Vivien Reid", set: "fdn", cardmarketId: 360512, key: "fdn|234" };
const borderlessVivien = { ...vivien, cardmarketId: 795179, key: "fdn|361" };
const elves = { name: "Llanowar Elves", set: "fdn", cardmarketId: 795134, key: "fdn|227" };

test("a card linked to its emblem gets the set's own unlinked product", () => {
  const corrected = correctedCardmarketIds([vivien, borderlessVivien, elves], products);

  assert.deepEqual([...corrected], [["fdn|234", 795133]]);
});

test("a mismatched card keeps its product when several could be the right one", () => {
  const borderlessElves = { ...elves, cardmarketId: 795202, key: "fdn|400" };
  const corrected = correctedCardmarketIds([vivien, elves, borderlessElves], products);

  assert.equal(corrected.size, 0);
});

test("a differently written product name without an exact alternative is kept", () => {
  const rats = { name: "Graf Rats", set: "fdn", cardmarketId: 290924, key: "fdn|91" };

  assert.equal(correctedCardmarketIds([rats, elves], products).size, 0);
});

test("rows shifted by one inside a set are put back, and what is left over is refused", () => {
  const shifted = [
    { idProduct: 1, name: "Milotic Lv.52 [Aqua Mirage | Dwindling Wave]", idExpansion: 9, idMetacard: 1 },
    { idProduct: 2, name: "Relicanth Lv.39 [Deep Sea Pressure]", idExpansion: 9, idMetacard: 2 },
    { idProduct: 3, name: "MGardevoir EX [Despair Ray]", idExpansion: 9, idMetacard: 3 },
    { idProduct: 4, name: "Gladion's Final Battle", idExpansion: 9, idMetacard: 4 },
  ];
  const link = (key: string, name: string, cardmarketId: number) => ({ key, name, set: "pl3", cardmarketId });
  const corrected = correctedCardmarketIds(
    [
      link("relicanth", "Relicanth", 1),
      link("yanma", "Yanma", 2),
      link("mega", "Mega Gardevoir EX", 3),
      link("translated", "Gladion's Showdown", 4),
    ],
    shifted,
  );

  assert.deepEqual([...corrected], [["relicanth", 2], ["yanma", null]]);
});

const bulkLines = [
  { id: "en-vivien", lang: "en", name: "Vivien Reid", set: "fdn", collector_number: "234", cardmarket_id: 360512 },
  { id: "en-borderless", lang: "en", name: "Vivien Reid", set: "fdn", collector_number: "361", cardmarket_id: 795179 },
  { id: "en-elves", lang: "en", name: "Llanowar Elves", set: "fdn", collector_number: "227", cardmarket_id: 795134 },
  { id: "de-vivien", lang: "de", name: "Vivien Reid", set: "fdn", collector_number: "234" },
];

function mockSources(context: TestContext) {
  context.mock.method(globalThis, "fetch", async (url: string | URL | Request) => {
    const path = String(url);
    if (path.endsWith("/bulk-data")) {
      return Response.json({
        data: ["default_cards", "all_cards"].map((type) => ({
          type,
          jsonl_download_uri: `https://bulk.test/${type}.jsonl.gz`,
        })),
      });
    }
    if (path.startsWith("https://bulk.test/")) {
      const lines = bulkLines.filter((line) => path.includes("all_cards") || line.lang === "en");
      return new Response(gzipSync(lines.map((line) => JSON.stringify(line)).join("\n")));
    }
    if (path.includes("/cards/search?")) return Response.json({ data: [], has_more: false });
    if (path.endsWith("/sets")) return Response.json({ data: [{ code: "fdn" }] });
    if (path.endsWith("/productList/products_singles_1.json")) return Response.json({ products });
    throw new Error(`Unexpected network request: ${path}`);
  });
}

test("sync stores the corrected product for English and other languages", async (context) => {
  mockSources(context);
  const sync = async (lang: string) =>
    new Map(
      (
        await scryfallSyncSource.fetchCards("https://corrected.scryfall.test/cards", () => {}, lang)
      ).map((card) => [card.id, JSON.parse(card.data)]),
    );

  const english = await sync("en");
  assert.equal(english.get("en-vivien").cardmarket_id, 795133);
  assert.equal(english.get("en-borderless").cardmarket_id, 795179);
  assert.equal(english.get("en-elves").cardmarket_id, 795134);
  assert.equal((await sync("de")).get("de-vivien").englishPrintingCardmarketId, 795133);
});
