import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveMaultHosting } from "@magic-vault/shared";

test("an explicit MAULT_HOSTING wins over the auth provider", () => {
  assert.equal(resolveMaultHosting("self", "neon"), "self");
  assert.equal(resolveMaultHosting(" hosted ", "local"), "hosted");
});

test("an unset MAULT_HOSTING follows the auth provider", () => {
  assert.equal(resolveMaultHosting(undefined, "neon"), "hosted");
  assert.equal(resolveMaultHosting("", undefined), "hosted");
  assert.equal(resolveMaultHosting(undefined, "local"), "self");
});

test("an unknown MAULT_HOSTING fails fast", () => {
  assert.throws(() => resolveMaultHosting("cloud", "neon"), /MAULT_HOSTING/);
});
