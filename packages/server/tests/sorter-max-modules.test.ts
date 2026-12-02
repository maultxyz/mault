import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { maxModulesForLayout } from "@magic-vault/shared";
import { sorterMaxModules } from "../src/lib/sorter-modules";

const configured = process.env.SORTER_MAX_MODULES;

afterEach(() => {
  if (configured === undefined) delete process.env.SORTER_MAX_MODULES;
  else process.env.SORTER_MAX_MODULES = configured;
});

test("the sorter module limit defaults to 10 and clamps the env to 1 to 10", () => {
  for (const [value, expected] of [
    [undefined, 10],
    ["", 10],
    ["not a number", 10],
    ["7", 7],
    ["0", 1],
    ["25", 10],
  ] as const) {
    if (value === undefined) delete process.env.SORTER_MAX_MODULES;
    else process.env.SORTER_MAX_MODULES = value;
    assert.equal(sorterMaxModules(), expected, String(value));
  }
});

test("a layout allows its first board's modules plus a second board's five, within the limit", () => {
  assert.equal(maxModulesForLayout("standard", 10), 10);
  assert.equal(maxModulesForLayout("legacy", 10), 8);
  assert.equal(maxModulesForLayout("standard", 5), 5);
  assert.equal(maxModulesForLayout("legacy", 2), 2);
});
