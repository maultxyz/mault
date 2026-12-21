import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDataSectionKeys } from "../src/lib/data-section-settings";

test("data section lists from the command line are checked against the known sections", () => {
  assert.deepEqual(parseDataSectionKeys(""), []);
  assert.deepEqual(parseDataSectionKeys("scanPhotos, priceHistory"), ["scanPhotos", "priceHistory"]);
  assert.throws(() => parseDataSectionKeys("scanPhotos,photos"), /Unknown data sections: photos/);
});
