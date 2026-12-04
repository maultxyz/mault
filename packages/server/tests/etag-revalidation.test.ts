import assert from "node:assert/strict";
import test from "node:test";
import { Hono } from "hono";
import type { AppEnv } from "../src/middleware/auth";
import { revalidateWithEtag } from "../src/middleware/etag";

test("revalidateWithEtag answers 304 for an unchanged body and asks clients to revalidate", async () => {
  const app = new Hono<AppEnv>().get("/games", revalidateWithEtag, (c) => c.json({ success: true, data: [1, 2, 3] }));
  const first = await app.request("/games");
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("Cache-Control"), "private, no-cache");
  const tag = first.headers.get("ETag");
  assert.match(tag ?? "", /^W\/"/);
  const second = await app.request("/games", { headers: { "If-None-Match": tag! } });
  assert.equal(second.status, 304);
  assert.equal(second.headers.get("Cache-Control"), "private, no-cache");
  const stale = await app.request("/games", { headers: { "If-None-Match": 'W/"other"' } });
  assert.equal(stale.status, 200);
});

test("revalidateWithEtag leaves error responses without a cache policy", async () => {
  const app = new Hono<AppEnv>().get("/missing", revalidateWithEtag, (c) => c.json({ success: false }, 404));
  const response = await app.request("/missing");
  assert.equal(response.status, 404);
  assert.equal(response.headers.get("Cache-Control"), null);
});
