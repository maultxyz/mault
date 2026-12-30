import assert from "node:assert/strict";
import { test } from "node:test";
import { KNOWN_PRICE_SOURCES_HEADER, PRICE_SOURCES, selectableOrgPriceSources } from "@magic-vault/shared";
import { Hono } from "hono";
import { savedOrgPriceSource } from "../src/lib/client-price-sources";
import { EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL } from "../src/lib/constants/http-caching";
import { priceSourcesForOldStoreApps } from "../src/middleware/client-price-sources";

const STORE_APP = { "User-Agent": "okhttp/4.12.0" };
const NEW_STORE_APP = { ...STORE_APP, [KNOWN_PRICE_SOURCES_HEADER]: PRICE_SOURCES.join(",") };
const BROWSER = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" };

function appAnswering(body: unknown, cacheControl?: string) {
  return new Hono().use(priceSourcesForOldStoreApps).get("/settings", (c) => {
    if (cacheControl) c.header("Cache-Control", cacheControl);
    return c.json(body);
  });
}

test("old store apps are told TCGplayer where the store uses Mana Pool, everyone else is told Mana Pool", async () => {
  const app = appAnswering({ data: { priceSource: "manapool", reservations: [{ priceSource: "manapool" }] } });
  const read = async (headers: Record<string, string>) => (await app.request("/settings", { headers })).json();
  assert.deepEqual(await read(STORE_APP), { data: { priceSource: "tcgplayer", reservations: [{ priceSource: "tcgplayer" }] } });
  assert.deepEqual(await read(NEW_STORE_APP), { data: { priceSource: "manapool", reservations: [{ priceSource: "manapool" }] } });
  assert.deepEqual(await read(BROWSER), { data: { priceSource: "manapool", reservations: [{ priceSource: "manapool" }] } });
});

test("sources old store apps know pass through untouched", async () => {
  const response = await appAnswering({ priceSource: "cardkingdom" }).request("/settings", { headers: STORE_APP });
  assert.deepEqual(await response.json(), { priceSource: "cardkingdom" });
});

test("an edge cached answer naming Mana Pool is never cached, so each client gets its own", async () => {
  const app = appAnswering({ priceSource: "manapool" }, EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL);
  const response = await app.request("/settings", { headers: BROWSER });
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.deepEqual(await response.json(), { priceSource: "manapool" });
  const other = await appAnswering({ priceSource: "tcgplayer" }, EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL).request("/settings", { headers: BROWSER });
  assert.equal(other.headers.get("Cache-Control"), EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL);
});

test("an old store app resending its TCGplayer stand-in keeps the store on Mana Pool", () => {
  const save = (requestedSource: "tcgplayer" | "cardmarket" | "manapool" | undefined, knowsEverySource: boolean) =>
    savedOrgPriceSource({ requestedSource, storedSource: "manapool", isManapoolPriceSourceEnabled: true, knowsEverySource });
  assert.equal(save("tcgplayer", false), "manapool");
  assert.equal(save("cardmarket", false), "cardmarket");
  assert.equal(save("tcgplayer", true), "tcgplayer");
  assert.equal(save(undefined, true), "manapool");
});

test("Mana Pool is chosen only while its flag is on, and a store already on it keeps it", () => {
  const save = (storedSource: "tcgplayer" | "manapool", isManapoolPriceSourceEnabled: boolean) =>
    savedOrgPriceSource({ requestedSource: "manapool", storedSource, isManapoolPriceSourceEnabled, knowsEverySource: true });
  assert.equal(save("tcgplayer", false), "tcgplayer");
  assert.equal(save("tcgplayer", true), "manapool");
  assert.equal(save("manapool", false), "manapool");
  assert.deepEqual(selectableOrgPriceSources(false, "tcgplayer"), ["tcgplayer", "cardmarket", "cardkingdom"]);
  assert.deepEqual(selectableOrgPriceSources(false, "manapool"), ["tcgplayer", "cardmarket", "cardkingdom", "manapool"]);
  assert.deepEqual(selectableOrgPriceSources(true, "tcgplayer"), ["tcgplayer", "cardmarket", "cardkingdom", "manapool"]);
});
