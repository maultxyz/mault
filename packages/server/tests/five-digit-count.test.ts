import assert from "node:assert/strict";
import test from "node:test";
import { formatFiveDigitCount } from "@magic-vault/shared";

test("counts of up to five digits are shown in full", () => {
  assert.equal(formatFiveDigitCount(0, "en"), "0");
  assert.equal(formatFiveDigitCount(12_345, "en"), "12,345");
  assert.equal(formatFiveDigitCount(99_999, "en"), "99,999");
});

test("longer counts are shortened to thousands and millions", () => {
  assert.equal(formatFiveDigitCount(100_000, "en"), "100k");
  assert.equal(formatFiveDigitCount(200_000, "en"), "200k");
  assert.equal(formatFiveDigitCount(1_000_000, "en"), "1m");
  assert.equal(formatFiveDigitCount(1_234_000, "en"), "1.234m");
  assert.equal(formatFiveDigitCount(12_345_678, "en"), "12.345m");
  assert.equal(formatFiveDigitCount(123_456_789, "en"), "123.45m");
});

test("shortened counts never round up to a total that was not reached", () => {
  assert.equal(formatFiveDigitCount(999_999, "en"), "999k");
  assert.equal(formatFiveDigitCount(1_999_999, "en"), "1.999m");
});

test("millions use the language's decimal separator", () => {
  assert.equal(formatFiveDigitCount(1_234_567, "de"), "1,234m");
});
