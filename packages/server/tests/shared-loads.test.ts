import assert from "node:assert/strict";
import test from "node:test";
import { createSharedLoads } from "../src/lib/shared-loads";

test("callers asking for the same key at once share one load", async () => {
  const loadOnce = createSharedLoads<number>();
  let loads = 0;
  const load = async () => ++loads;
  assert.deepEqual(await Promise.all([loadOnce("a", load), loadOnce("a", load), loadOnce("b", load)]), [1, 1, 2]);
  assert.equal(await loadOnce("a", load), 3);
});

test("a failed load is not remembered", async () => {
  const loadOnce = createSharedLoads<string>();
  await assert.rejects(loadOnce("a", async () => Promise.reject(new Error("down"))));
  assert.equal(await loadOnce("a", async () => "back"), "back");
});
