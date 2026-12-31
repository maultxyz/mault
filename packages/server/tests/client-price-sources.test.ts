import assert from "node:assert/strict";
import { test } from "node:test";
import {
  KNOWN_PRICE_SOURCES_HEADER,
  mergeSellPriceConfigUpdate,
  PRICE_SOURCES,
  selectableOrgPriceSources,
  toSellPriceConfig,
  type PricingRule,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { savedOrgPriceSource } from "../src/lib/client-price-sources";
import { EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL } from "../src/lib/constants/http-caching";
import { priceSourcesForOlderApps } from "../src/middleware/client-price-sources";

const OLD_STORE_APP = { "User-Agent": "okhttp/4.12.0" };
const NEW_STORE_APP = { ...OLD_STORE_APP, [KNOWN_PRICE_SOURCES_HEADER]: PRICE_SOURCES.join(",") };
const BROWSER = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" };
const OLD_APP_SOURCES = ["tcgplayer", "cardmarket", "cardkingdom"] as const;

function appAnswering(body: unknown, cacheControl?: string) {
  return new Hono().use(priceSourcesForOlderApps).get("/settings", (c) => {
    if (cacheControl) c.header("Cache-Control", cacheControl);
    return c.json(body);
  });
}

test("an app without a source is told that source's fallback, everyone else the source", async () => {
  const app = appAnswering({ data: { priceSource: "manapool", reservations: [{ priceSource: "manapool" }] } });
  const read = async (headers: Record<string, string>) => (await app.request("/settings", { headers })).json();
  assert.deepEqual(await read(OLD_STORE_APP), { data: { priceSource: "tcgplayer", reservations: [{ priceSource: "tcgplayer" }] } });
  assert.deepEqual(await read({ ...OLD_STORE_APP, [KNOWN_PRICE_SOURCES_HEADER]: "tcgplayer,cardmarket" }), {
    data: { priceSource: "tcgplayer", reservations: [{ priceSource: "tcgplayer" }] },
  });
  assert.deepEqual(await read(NEW_STORE_APP), { data: { priceSource: "manapool", reservations: [{ priceSource: "manapool" }] } });
  assert.deepEqual(await read(BROWSER), { data: { priceSource: "manapool", reservations: [{ priceSource: "manapool" }] } });
});

test("sources an app knows pass through untouched", async () => {
  const response = await appAnswering({ priceSource: "cardkingdom" }).request("/settings", { headers: OLD_STORE_APP });
  assert.deepEqual(await response.json(), { priceSource: "cardkingdom" });
});

test("an edge cached answer naming a source some apps lack is never cached", async () => {
  const app = appAnswering({ priceSource: "manapool" }, EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL);
  const response = await app.request("/settings", { headers: BROWSER });
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.deepEqual(await response.json(), { priceSource: "manapool" });
  const other = await appAnswering({ priceSource: "tcgplayer" }, EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL).request("/settings", { headers: BROWSER });
  assert.equal(other.headers.get("Cache-Control"), EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL);
});

test("an app resending its stand-in keeps the store on the source it doesn't know", () => {
  const save = (requestedSource: "tcgplayer" | "cardmarket" | undefined, knownSources: readonly ("tcgplayer" | "cardmarket" | "cardkingdom" | "manapool")[]) =>
    savedOrgPriceSource({ requestedSource, storedSource: "manapool", isReleased: () => true, knownSources });
  assert.equal(save("tcgplayer", OLD_APP_SOURCES), "manapool");
  assert.equal(save("cardmarket", OLD_APP_SOURCES), "cardmarket");
  assert.equal(save("tcgplayer", PRICE_SOURCES), "tcgplayer");
  assert.equal(save(undefined, PRICE_SOURCES), "manapool");
});

test("an unreleased source is chosen only by a store already on it", () => {
  const save = (storedSource: "tcgplayer" | "manapool", isReleased: boolean) =>
    savedOrgPriceSource({ requestedSource: "manapool", storedSource, isReleased: () => isReleased, knownSources: PRICE_SOURCES });
  assert.equal(save("tcgplayer", false), "tcgplayer");
  assert.equal(save("tcgplayer", true), "manapool");
  assert.equal(save("manapool", false), "manapool");
  const flags = (manapoolPrices: boolean) => (key: string) => key === "manapoolPrices" && manapoolPrices;
  assert.deepEqual(selectableOrgPriceSources(flags(false), "tcgplayer"), ["tcgplayer", "cardmarket", "cardkingdom"]);
  assert.deepEqual(selectableOrgPriceSources(flags(false), "manapool"), ["tcgplayer", "cardmarket", "cardkingdom", "manapool"]);
  assert.deepEqual(selectableOrgPriceSources(flags(true), "tcgplayer"), ["tcgplayer", "cardmarket", "cardkingdom", "manapool"]);
});

function rule(id: string, inputs: PricingRule["price"]["inputs"]): PricingRule {
  const fallback = toSellPriceConfig({}).fallbackRule;
  return { ...fallback, id, name: id, isEnabled: true, price: { ...fallback.price, inputs } };
}

test("an app that can't read a rule keeps it when it saves the rules it can read", () => {
  const manapoolRule = rule("00000000-0000-4000-8000-000000000001", ["manapoolMarket"]);
  const tcgplayerRule = rule("00000000-0000-4000-8000-000000000002", ["tcgMarket"]);
  const stored = toSellPriceConfig({ rules: [manapoolRule, tcgplayerRule] });
  const resent = { rules: [{ ...tcgplayerRule, isEnabled: false }] };
  const fromOldApp = mergeSellPriceConfigUpdate(stored, resent, new Date(), OLD_APP_SOURCES);
  assert.deepEqual(fromOldApp.rules.map(({ id, isEnabled }) => [id, isEnabled]), [
    [manapoolRule.id, true],
    [tcgplayerRule.id, false],
  ]);
  const fromNewApp = mergeSellPriceConfigUpdate(stored, resent, new Date(), PRICE_SOURCES);
  assert.deepEqual(fromNewApp.rules.map(({ id }) => id), [tcgplayerRule.id]);
});
