import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveCountedPageWindow } from "../src/lib/counted-page-window";
import { resolvePageWindow } from "../src/lib/paging";

test("a counted page window matches the window over every guid", () => {
  const guids = Array.from({ length: 23 }, (_, index) => `guid-${index}`);
  for (const total of [0, 1, 10, 23]) {
    const ordered = guids.slice(0, total);
    for (const pageSize of [1, 5, 10, 50]) {
      for (const page of [null, 1, 2, 3, 9]) {
        for (const selected of [null, "guid-0", "guid-7", "guid-22", "missing"]) {
          const params = { page, pageSize, selected };
          const { guids: _guids, ...expected } = resolvePageWindow(params, ordered);
          const selectedIndex = page === null && selected ? ordered.indexOf(selected) : -1;
          assert.deepEqual(
            resolveCountedPageWindow(params, total, selectedIndex),
            expected,
          );
        }
      }
    }
  }
});
