import assert from "node:assert/strict";
import { test } from "node:test";
import { Hono } from "hono";
import { INHERITED_AUTH } from "../src/lib/constants/inherited-auth";
import { requireAuth, requireOrg, type AppEnv } from "../src/middleware/auth";

const app = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, (c) => c.json({ userId: c.get("userId"), orgId: c.get("orgId") }))
  .post("/", requireAuth, requireOrg, (c) => c.json({ success: true }));

const inheritedEnv: AppEnv["Bindings"] = {
  [INHERITED_AUTH]: {
    jwtClaims: "{}",
    userId: "user-1",
    userRole: "user",
    orgId: "org-1",
    orgRole: "member",
    impersonatedBy: null,
  },
};

test("an inner read reuses the sign-in its outer request already checked", async () => {
  const response = await app.request("/", { headers: { "X-Org-Id": "org-2" } }, inheritedEnv);
  assert.deepEqual(await response.json(), { userId: "user-1", orgId: "org-1" });
});

test("a request can't claim an inherited sign-in, and an inner write is checked again", async () => {
  const claimed = await app.request("/", { headers: { "inherited-auth": "user-1", "X-Org-Id": "org-1" } });
  assert.equal(claimed.status, 401);
  const write = await app.request("/", { method: "POST" }, inheritedEnv);
  assert.equal(write.status, 400);
});
