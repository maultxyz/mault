import assert from "node:assert/strict";
import { test } from "node:test";
import { safeStorefrontReturnPath, storefrontOriginHostname } from "@magic-vault/shared";
import {
  redeemStorefrontAuthCode,
  signStorefrontAuthCode,
  storefrontAuthCodeChallengeOf,
} from "../src/lib/storefront-auth";

process.env.IMPERSONATION_SECRET ??= "storefront-auth-test-secret";

const ORIGIN = "https://shop.example.com";
const VERIFIER = "a".repeat(43);

test("accepts only bare origins", () => {
  assert.equal(storefrontOriginHostname("https://shop.example.com"), "shop.example.com");
  assert.equal(storefrontOriginHostname("http://shop.localhost:5173"), "shop.localhost");
  assert.equal(storefrontOriginHostname("ftp://shop.example.com"), null);
  assert.equal(storefrontOriginHostname("https://shop.example.com/"), null);
  assert.equal(storefrontOriginHostname("https://Shop.Example.com"), null);
  assert.equal(storefrontOriginHostname("https://user@shop.example.com"), null);
});

test("keeps return paths on the same site", () => {
  assert.equal(safeStorefrontReturnPath("/shop/abc?q=1"), "/shop/abc?q=1");
  assert.equal(safeStorefrontReturnPath("//evil.example"), null);
  assert.equal(safeStorefrontReturnPath("https://evil.example"), null);
  assert.equal(safeStorefrontReturnPath("/\\evil.example"), null);
});

test("redeems a code once with the matching verifier", async () => {
  const code = await signStorefrontAuthCode("user-1", ORIGIN, storefrontAuthCodeChallengeOf(VERIFIER));
  assert.equal(await redeemStorefrontAuthCode(code, VERIFIER, ORIGIN), "user-1");
  assert.equal(await redeemStorefrontAuthCode(code, VERIFIER, ORIGIN), null);
});

test("refuses a code with the wrong verifier, and burns it", async () => {
  const code = await signStorefrontAuthCode("user-1", ORIGIN, storefrontAuthCodeChallengeOf(VERIFIER));
  assert.equal(await redeemStorefrontAuthCode(code, "b".repeat(43), ORIGIN), null);
  assert.equal(await redeemStorefrontAuthCode(code, VERIFIER, ORIGIN), null);
});

test("refuses a code redeemed on another domain", async () => {
  const code = await signStorefrontAuthCode("user-1", ORIGIN, storefrontAuthCodeChallengeOf(VERIFIER));
  assert.equal(await redeemStorefrontAuthCode(code, VERIFIER, "https://other.example.com"), null);
});
