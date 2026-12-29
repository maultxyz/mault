import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_URL = "postgres://user:password@localhost:1/unused";
process.env.NEON_AUTH_URL ??= "https://auth.example.com/neondb/auth";
process.env.IMPERSONATION_SECRET = "test-impersonation-secret";

test("a failed session lookup is an error, never an ended impersonation", async () => {
  const { signImpersonationToken, verifyRequestToken } = await import("../src/middleware/auth");
  const { token } = await signImpersonationToken(
    "admin-1",
    "user-1",
    "6b7f8a52-0f1e-4c3f-9a53-2f1d6a0c9b11",
  );
  await assert.rejects(verifyRequestToken(token));
});

test("a tampered impersonation token is refused without a lookup", async () => {
  const { signImpersonationToken, verifyHardwareClientToken } = await import("../src/middleware/auth");
  const { token } = await signImpersonationToken(
    "admin-1",
    "user-1",
    "6b7f8a52-0f1e-4c3f-9a53-2f1d6a0c9b11",
  );
  const [header, payload] = token.split(".");
  assert.equal(await verifyHardwareClientToken(`${header}.${payload}.AAAA`), null);
});
