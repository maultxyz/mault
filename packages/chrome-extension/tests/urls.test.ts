import assert from "node:assert/strict";
import { test } from "node:test";
import { csvFilename, maultApiUrl } from "../src/lib/urls";

test("API urls always point at hosted Mault and file names carry the date", () => {
  assert.equal(maultApiUrl("/collections"), "https://mault.xyz/api/v1/collections");
  assert.equal(csvFilename("mault-tcgplayer", new Date("2026-11-28T10:00:00Z")), "mault-tcgplayer-2026-11-28.csv");
});
