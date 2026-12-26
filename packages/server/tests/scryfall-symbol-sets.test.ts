import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { gzipSync } from "node:zlib";
import type { PlayingCard } from "@magic-vault/shared";
import { buildScryfallSymbolSetIndex } from "../src/lib/adapters/scryfall/scryfall-sets";
import { scryfallSyncSource } from "../src/lib/adapters/scryfall/sync";
import { scryfallPrintingMarkGroups } from "../src/lib/printing-marks/groups";

const sets = [
  { code: "lci", icon_svg_uri: "https://svgs.test/sets/lci.svg?1702270800" },
  { code: "plci", parent_set_code: "lci", icon_svg_uri: "https://svgs.test/sets/lci.svg?1702270800" },
  { code: "lcc", parent_set_code: "lci", icon_svg_uri: "https://svgs.test/sets/lcc.svg?1702270800" },
  { code: "tlcc", parent_set_code: "lcc", icon_svg_uri: "https://svgs.test/sets/lcc.svg?1702270800" },
  { code: "pnone", parent_set_code: "missing", icon_svg_uri: "https://svgs.test/sets/star.svg" },
];

const bulkLines = [
  { id: "regular", lang: "en", name: "Fabrication Foundry", set: "lci", collector_number: "12" },
  { id: "promo", lang: "en", name: "Fabrication Foundry", set: "plci", collector_number: "12p" },
  { id: "commander", lang: "en", name: "Some Commander Card", set: "lcc", collector_number: "1" },
];

function mockScryfall(context: TestContext, setsStatus = 200) {
  context.mock.method(globalThis, "fetch", async (url: string | URL | Request) => {
    const path = String(url);
    if (path.endsWith("/bulk-data")) {
      return Response.json({ data: [{ type: "default_cards", jsonl_download_uri: "https://bulk.test/default.jsonl.gz" }] });
    }
    if (path === "https://bulk.test/default.jsonl.gz") {
      return new Response(gzipSync(bulkLines.map((line) => JSON.stringify(line)).join("\n")));
    }
    if (path.includes("/cards/search?")) {
      return Response.json({ data: [], has_more: false });
    }
    if (path.endsWith("/sets")) {
      return setsStatus === 200
        ? Response.json({ data: sets })
        : new Response("unavailable", { status: setsStatus });
    }
    if (path.includes("/productList/")) {
      return Response.json({ products: [] });
    }
    throw new Error(`Unexpected network request: ${path}`);
  });
}

test("promo sets that print their parent's symbol map to the parent set", () => {
  const index = buildScryfallSymbolSetIndex(sets);

  assert.equal(index.get("plci"), "lci");
  assert.equal(index.get("tlcc"), "lcc");
  assert.equal(index.has("lcc"), false);
  assert.equal(index.has("lci"), false);
  assert.equal(index.has("pnone"), false);
});

test("sync stamps the symbol set only on cards whose set prints another set's symbol", async (context) => {
  mockScryfall(context);

  const cards = await scryfallSyncSource.fetchCards("https://symbols.scryfall.test/cards", () => {}, "en");
  const dataById = new Map(cards.map((card) => [card.id, JSON.parse(card.data)]));

  assert.equal(dataById.get("promo").scryfall_symbol_set, "lci");
  assert.equal("scryfall_symbol_set" in dataById.get("regular"), false);
  assert.equal("scryfall_symbol_set" in dataById.get("commander"), false);
  assert.equal(cards.find((card) => card.id === "regular")?.data, JSON.stringify(bulkLines[0]));
});

test("a promo printing shares the set symbol group of its parent set's printing", () => {
  const groupsOf = (raw: Record<string, unknown>) =>
    scryfallPrintingMarkGroups({ raw } as unknown as PlayingCard);
  const base = { rarity: "rare", frame: "2015", border_color: "black", layout: "normal" };

  assert.equal(
    groupsOf({ ...base, set: "plci", scryfall_symbol_set: "lci" }).setSymbol,
    groupsOf({ ...base, set: "lci" }).setSymbol,
  );
  assert.notEqual(
    groupsOf({ ...base, set: "lcc" }).setSymbol,
    groupsOf({ ...base, set: "lci" }).setSymbol,
  );
});

test("sync stops before writing cards when the set list keeps failing", async (context) => {
  mockScryfall(context, 503);

  await assert.rejects(
    scryfallSyncSource.fetchCards("https://failing-sets.scryfall.test/cards", () => {}, "en"),
    /set list fetch failed: 503/,
  );
});
