import assert from "node:assert/strict";
import { test } from "node:test";
import { printingMatchScore } from "@magic-vault/shared";

test("printingMatchScore scores the closest real camera scans as 100", () => {
  assert.equal(printingMatchScore(0, 0.4), 100);
  assert.equal(printingMatchScore(0.1, 0.4), 100);
});

test("printingMatchScore scores a median camera scan at 75 and the 75th percentile at 50", () => {
  assert.equal(printingMatchScore(0.23, 0.4), 75);
  assert.equal(printingMatchScore(0.3, 0.4), 50);
});

test("printingMatchScore interpolates between anchors", () => {
  assert.equal(printingMatchScore(0.35, 0.4), 25);
});

test("printingMatchScore scores the acceptance threshold and anything past it as 0", () => {
  assert.equal(printingMatchScore(0.4, 0.4), 0);
  assert.equal(printingMatchScore(0.9, 0.4), 0);
});

test("printingMatchScore scales the anchors with the threshold", () => {
  assert.equal(printingMatchScore(0.2, 0.8), 100);
  assert.equal(printingMatchScore(0.46, 0.8), 75);
});

test("printingMatchScore never scores without a usable threshold", () => {
  assert.equal(printingMatchScore(0.1, 0), 0);
});
