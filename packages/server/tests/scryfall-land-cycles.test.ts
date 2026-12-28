import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { gzipSync } from "node:zlib";
import { scryfallSyncSource } from "../src/lib/adapters/scryfall/sync";

const bulkLines = [
  { id: "tarn", lang: "en", name: "Scalding Tarn", set: "zen", collector_number: "223" },
  { id: "bolt", lang: "en", name: "Lightning Bolt", set: "2x2", collector_number: "117" },
  {
    id: "pathway",
    lang: "en",
    name: "Riverglide Pathway // Lavaglide Pathway",
    set: "znr",
    collector_number: "264",
    card_faces: [{ name: "Riverglide Pathway" }, { name: "Lavaglide Pathway" }],
  },
  { id: "new-fetch", lang: "en", name: "Brand New Fetchland", set: "new", collector_number: "1" },
];

function mockScryfall(
  context: TestContext,
  {
    failingCycle,
    rateLimitedOnceCycle,
    liveNamesByCycle = {},
  }: { failingCycle?: string; rateLimitedOnceCycle?: string; liveNamesByCycle?: Record<string, string[]> } = {},
) {
  let rateLimitSent = false;
  context.mock.method(globalThis, "fetch", async (url: string | URL | Request) => {
    const path = String(url);
    if (path.endsWith("/bulk-data")) {
      return Response.json({ data: [{ type: "default_cards", jsonl_download_uri: "https://bulk.test/default.jsonl.gz" }] });
    }
    if (path === "https://bulk.test/default.jsonl.gz") {
      return new Response(gzipSync(bulkLines.map((line) => JSON.stringify(line)).join("\n")));
    }
    if (path.endsWith("/sets")) {
      return Response.json({ data: [{ code: "zen", icon_svg_uri: "https://svgs.test/sets/zen.svg" }] });
    }
    const cycle = new URL(path).searchParams.get("q")?.replace(/^is:/, "");
    if (cycle) {
      if (cycle === failingCycle) return new Response("unavailable", { status: 503 });
      if (cycle === rateLimitedOnceCycle && !rateLimitSent) {
        rateLimitSent = true;
        return new Response("slow down", { status: 429, headers: { "Retry-After": "1" } });
      }
      const names = liveNamesByCycle[cycle] ?? [];
      return Response.json({ data: names.map((name) => ({ name })), has_more: false });
    }
    if (path.includes("/productList/")) {
      return Response.json({ products: [] });
    }
    throw new Error(`Unexpected network request: ${path}`);
  });
}

test("sync tags only land cycle cards, including live cycle members and front faces", async (context) => {
  mockScryfall(context, { liveNamesByCycle: { fetchland: ["Brand New Fetchland"] } });

  const cards = await scryfallSyncSource.fetchCards("https://tagged.scryfall.test/cards", () => {}, "en");
  const dataById = new Map(cards.map((card) => [card.id, JSON.parse(card.data)]));

  assert.deepEqual(dataById.get("tarn").scryfall_land_cycle, ["fetchland"]);
  assert.deepEqual(dataById.get("pathway").scryfall_land_cycle, ["pathway"]);
  assert.deepEqual(dataById.get("new-fetch").scryfall_land_cycle, ["fetchland"]);
  assert.equal("scryfall_land_cycle" in dataById.get("bolt"), false);
  assert.equal(cards.find((card) => card.id === "bolt")?.data, JSON.stringify(bulkLines[1]));
});

test("sync waits out a rate-limited land cycle search and still tags cards", async (context) => {
  mockScryfall(context, { rateLimitedOnceCycle: "creatureland" });

  const cards = await scryfallSyncSource.fetchCards("https://rate-limited.scryfall.test/cards", () => {}, "en");
  const dataById = new Map(cards.map((card) => [card.id, JSON.parse(card.data)]));

  assert.deepEqual(dataById.get("tarn").scryfall_land_cycle, ["fetchland"]);
});

test("sync stops before writing cards when a land cycle search keeps failing", async (context) => {
  mockScryfall(context, { failingCycle: "shockland" });

  await assert.rejects(
    scryfallSyncSource.fetchCards("https://failing.scryfall.test/cards", () => {}, "en"),
    /is:shockland search failed: 503/,
  );
});
