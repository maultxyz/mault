import assert from "node:assert/strict";
import { test } from "node:test";
import { fallbackImageUrl } from "../src/lib/image-fallback-url";
import { fetchProxiedImage } from "../src/lib/image-proxy-fetch";

test("a TCGdex asset falls back to the European host with the same path", () => {
  assert.equal(
    fallbackImageUrl("https://assets.tcgdex.net/en/base/base1/58/high.webp"),
    "https://assets.eu-west.tcgdex.net/en/base/base1/58/high.webp",
  );
});

test("the image proxy tries the fallback host when the primary answers 404", async (context) => {
  const requested: string[] = [];
  context.mock.method(globalThis, "fetch", async (url: string | URL | Request) => {
    requested.push(String(url));
    return String(url).includes("eu-west")
      ? new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/webp" } })
      : new Response("missing", { status: 404 });
  });
  const image = await fetchProxiedImage("https://assets.tcgdex.net/en/base/base1/58/high.webp", () => true);
  assert.equal("body" in image && image.contentType, "image/webp");
  assert.deepEqual(requested, [
    "https://assets.tcgdex.net/en/base/base1/58/high.webp",
    "https://assets.eu-west.tcgdex.net/en/base/base1/58/high.webp",
  ]);
});

test("the image proxy reports the fallback's failure when both hosts miss", async (context) => {
  context.mock.method(globalThis, "fetch", async () => new Response("missing", { status: 404 }));
  const image = await fetchProxiedImage("https://assets.tcgdex.net/en/base/base1/58/high.webp", () => true);
  assert.equal("failureReason" in image && image.upstreamStatus, 404);
});

test("hosts without a fallback return null", () => {
  assert.equal(fallbackImageUrl("https://cards.scryfall.io/normal/front/a/b/card.jpg"), null);
  assert.equal(fallbackImageUrl("https://assets.eu-west.tcgdex.net/en/base/base1/58/high.webp"), null);
});
