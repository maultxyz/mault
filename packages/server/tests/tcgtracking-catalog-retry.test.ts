import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTcgtrackingCatalog } from "../src/lib/tcgtracking/catalog";
import { resetSyncFetchCompleteness, syncFetchIncompleteReasons } from "../src/lib/sync-job/fetch-completeness";

test("a set that fails once is fetched again, so its cards keep their products", async (context) => {
  resetSyncFetchCompleteness();
  let setRequests = 0;
  context.mock.method(globalThis, "fetch", async (url: string | URL | Request) => {
    if (String(url).endsWith("/sets")) {
      return Response.json({
        sets: [{ id: 1, name: "Test Set", abbreviation: "test", product_count: 1, published_on: "2026-01-01" }],
      });
    }
    setRequests += 1;
    return setRequests === 1
      ? new Response(null, { status: 503 })
      : Response.json({ products: [{ id: 11, name: "Card", number: "1", rarity: null, ext_data: null, image_url: null }] });
  });

  const entries = await loadTcgtrackingCatalog(990001);

  assert.deepEqual(entries.map(({ product }) => product.id), [11]);
  assert.deepEqual([...syncFetchIncompleteReasons()], []);
});
