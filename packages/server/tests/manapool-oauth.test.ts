import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { startManapoolAuthorization, takeManapoolAuthorization } from "../src/lib/manapool/authorizations";
import { createPkcePair } from "../src/lib/manapool/oauth";

const config = {
  clientId: "client-1",
  clientSecret: "secret-1",
  redirectUri: "https://mault.example/api/public/manapool/callback",
};

test("the PKCE challenge is the base64url SHA-256 of the verifier", () => {
  const { codeVerifier, codeChallenge } = createPkcePair();
  assert.match(codeVerifier, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(codeChallenge, createHash("sha256").update(codeVerifier).digest("base64url"));
});

test("the authorize URL asks for inventory and order scopes with S256 PKCE and a state that works once", () => {
  const url = new URL(startManapoolAuthorization(config, "org-1", "user-1", "app"));
  assert.equal(url.origin + url.pathname, "https://auth.manapool.com/oauth2/auth");
  assert.equal(url.searchParams.get("client_id"), "client-1");
  assert.equal(url.searchParams.get("redirect_uri"), config.redirectUri);
  assert.equal(url.searchParams.get("scope"), "inventory:read inventory:write orders:read offline_access");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  const state = url.searchParams.get("state") ?? "";
  const pending = takeManapoolAuthorization(state);
  assert.equal(pending?.orgId, "org-1");
  assert.equal(pending?.returnTo, "app");
  assert.equal(
    url.searchParams.get("code_challenge"),
    createHash("sha256").update(pending?.codeVerifier ?? "").digest("base64url"),
  );
  assert.equal(takeManapoolAuthorization(state), null);
});
