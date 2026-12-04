import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { withShortLinkClickCounts } from "../src/lib/short-link-clicks";
import {
  findShortLinkClicks,
  findShortLinkTargetPath,
  listCustomShortLinks,
  registerShortLinks,
} from "../src/lib/shortener-client";

const originalFetch = globalThis.fetch;
const originalEnvironment = { ...process.env };

function respondWith(body: string, status: number) {
  globalThis.fetch = async () => new Response(body, { status });
}

beforeEach(() => {
  process.env.SHORT_LINK_BASE_URL = "https://short.example";
  process.env.SHORTENER_URL = "https://short.example";
  process.env.SHORTENER_API_SECRET = "test-secret";
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  process.env = { ...originalEnvironment };
});

test("a shortener without the custom links route fails with the URL and status, not a JSON parse error", async () => {
  respondWith("404 Not Found", 404);
  await assert.rejects(listCustomShortLinks(), /GET https:\/\/short\.example\/internal\/custom-links failed: 404/);
});

test("registering links fails when the shortener route is missing instead of silently succeeding", async () => {
  respondWith("404 Not Found", 404);
  await assert.rejects(
    registerShortLinks([{ code: "abc123", targetPath: "/watch/x", expiresAt: null }]),
    /failed: 404/,
  );
});

test("an unknown short code is still not found", async () => {
  respondWith(JSON.stringify({ success: false }), 404);
  assert.equal(await findShortLinkTargetPath("missing"), null);
});

test("click counts come back keyed by code", async () => {
  const clicks = { abc123: { clickCount: 4, lastClickedAt: "2026-12-01T00:00:00.000Z" } };
  let requestBody = "";
  globalThis.fetch = async (_url, init) => {
    requestBody = String(init?.body);
    return new Response(JSON.stringify({ success: true, data: clicks }), { status: 200 });
  };
  assert.deepEqual(await findShortLinkClicks(["abc123", "def456"]), clicks);
  assert.deepEqual(JSON.parse(requestBody), { codes: ["abc123", "def456"] });
});

test("click counts are skipped without a request while the feature flag is off", async () => {
  globalThis.fetch = async () => {
    throw new Error("The shortener must not be called.");
  };
  const links = [{ shortCode: "abc123" }];
  assert.deepEqual(await withShortLinkClickCounts(links, { orgId: "org", isStaff: true }), links);
});
