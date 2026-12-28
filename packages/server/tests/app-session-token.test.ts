import assert from "node:assert/strict";
import { test } from "node:test";
import { appSessionSchema } from "@magic-vault/shared";
import { neonSessionTokenOf } from "../src/lib/app-session-token";

test("reads the stored session token from the signed cookie value", () => {
  assert.equal(neonSessionTokenOf("abcDEF123.c2lnbmF0dXJl%2Bx%3D"), "abcDEF123");
  assert.equal(neonSessionTokenOf("abcDEF123.c2ln.bmF0"), "abcDEF123");
  assert.equal(neonSessionTokenOf("abcDEF123"), "abcDEF123");
});

test("requires a session token", () => {
  assert.equal(appSessionSchema.safeParse(null).success, false);
  assert.equal(appSessionSchema.safeParse({ sessionToken: "" }).success, false);
  assert.equal(appSessionSchema.safeParse({ sessionToken: "a" }).success, true);
});
