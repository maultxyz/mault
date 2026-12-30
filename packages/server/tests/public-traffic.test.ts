import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { Hono } from "hono";
import {
  SHARE_LINK_RATE_LIMIT_REQUESTS,
  SHARE_LINK_RATE_LIMIT_REQUESTS_WITH_VISITOR_LIMIT,
} from "../src/lib/constants/api-keys";
import {
  EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL,
  UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL,
} from "../src/lib/constants/http-caching";
import { PUBLIC_VISITOR_RATE_LIMIT_REQUESTS } from "../src/lib/constants/rate-limit";
import { rejectWhenShareLinkRateLimited } from "../src/lib/share-link-rate-limit";
import { visitorAddressKey } from "../src/lib/visitor-address";
import { createPublicCardBrowseRoute } from "../src/routes/public/card-browse";
import { publicRouter } from "../src/routes/public";
import type { PublicCardBrowseScope } from "../src/lib/interfaces/public-cards";
import { createTtlCache } from "../src/lib/ttl-cache";
import { publicCardReadsKey } from "../src/lib/public-card-browse";

const app = new Hono()
  .get("/link/:token", (c) => rejectWhenShareLinkRateLimited(c, c.req.param("token")) ?? c.text("ok"))
  .get("/address", (c) => c.text(visitorAddressKey(c) ?? "none"));

async function allowedCount(token: string, requests: number, addressOf?: (index: number) => string) {
  let allowed = 0;
  for (let index = 0; index < requests; index++) {
    const response = await app.request(`/link/${token}`, {
      headers: addressOf ? { "CF-Connecting-IP": addressOf(index) } : {},
    });
    if (response.status === 200) allowed += 1;
    else assert.ok(Number(response.headers.get("Retry-After")) >= 0);
  }
  return allowed;
}

afterEach(() => {
  delete process.env.VISITOR_ADDRESS_HEADER;
});

test("without a configured header the address header is ignored and the link limit holds", async () => {
  const allowed = await allowedCount("unset", SHARE_LINK_RATE_LIMIT_REQUESTS + 10, (index) => `10.0.0.${index}`);
  assert.equal(allowed, SHARE_LINK_RATE_LIMIT_REQUESTS);
});

test("a configured header that is missing keeps the lower link limit", async () => {
  process.env.VISITOR_ADDRESS_HEADER = "CF-Connecting-IP";
  assert.equal(await allowedCount("missing", SHARE_LINK_RATE_LIMIT_REQUESTS + 10), SHARE_LINK_RATE_LIMIT_REQUESTS);
});

test("one busy visitor is stopped without blocking others on the same link", async () => {
  process.env.VISITOR_ADDRESS_HEADER = "CF-Connecting-IP";
  const allowed = await allowedCount("busy", PUBLIC_VISITOR_RATE_LIMIT_REQUESTS + 10, () => "203.0.113.1");
  assert.equal(allowed, PUBLIC_VISITOR_RATE_LIMIT_REQUESTS);
  assert.equal(await allowedCount("busy", 1, () => "203.0.113.2"), 1);
});

test("the link backstop still holds when many visitors share a link", async () => {
  process.env.VISITOR_ADDRESS_HEADER = "CF-Connecting-IP";
  const allowed = await allowedCount(
    "crowd",
    SHARE_LINK_RATE_LIMIT_REQUESTS_WITH_VISITOR_LIMIT + 10,
    (index) => `198.51.${Math.floor(index / 250)}.${index % 250}`,
  );
  assert.equal(allowed, SHARE_LINK_RATE_LIMIT_REQUESTS_WITH_VISITOR_LIMIT);
});

test("IPv6 visitors are counted by their /64 network", async () => {
  process.env.VISITOR_ADDRESS_HEADER = "CF-Connecting-IP";
  const keyOf = async (address: string) =>
    (await app.request("/address", { headers: { "CF-Connecting-IP": address } })).text();
  assert.equal(await keyOf("2001:db8:1:2:aaaa::1"), "2001:db8:1:2");
  assert.equal(await keyOf("2001:0DB8:0001:0002::ffff"), "2001:db8:1:2");
  assert.equal(await keyOf("2001:db8::1"), "2001:db8:0:0");
  assert.notEqual(await keyOf("2001:db8:1:3::1"), "2001:db8:1:2");
  assert.equal(await keyOf("203.0.113.9"), "203.0.113.9");
});

test("only successful reads without a token may be cached at the edge", async () => {
  const scope: PublicCardBrowseScope = {
    orgId: "org",
    collectionIds: [1],
    storageLocationIds: [],
    inventoryOnly: false,
    hidesCardsReservedByOpenPicks: false,
    hidesCardsHeldByReservations: false,
    hidesPrivateCards: false,
    showsPrices: false,
    showsScans: false,
    readsCacheKey: "catalog",
  };
  const readsCache = createTtlCache<unknown>({ name: "test.publicTraffic", ttlMs: 60_000, maxEntries: 10 });
  for (const query of [{}, { token: "secret" }]) {
    const key = publicCardReadsKey(scope, "cards", query);
    assert.ok(key);
    readsCache.set(key, { cards: [] });
  }
  const browse = createPublicCardBrowseRoute({
    readsCache,
    resolveScope: async (c) => (c.req.query("invalid") ? null : scope),
    isEdgeCacheable: (c) => !c.req.query("token"),
  });
  const cacheControlOf = async (path: string) => (await browse.request(path)).headers.get("Cache-Control");
  assert.equal(await cacheControlOf("/cards"), EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL);
  assert.equal(await cacheControlOf("/cards?token=secret"), null);
  assert.equal(await cacheControlOf("/cards?invalid=1"), null);
  assert.equal(await cacheControlOf("/cards/not-a-uuid"), null);
});

test("public responses without their own caching are never stored", async () => {
  const cacheControlOf = async (path: string) => (await publicRouter.request(path)).headers.get("Cache-Control");
  assert.equal(await cacheControlOf("/version"), UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL);
  assert.equal(await cacheControlOf("/shop-catalog?catalog=nope"), UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL);
  assert.equal(await cacheControlOf("/org-profile?handle="), UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL);
  assert.equal(await cacheControlOf("/short-link?code=!"), "no-store");
});
