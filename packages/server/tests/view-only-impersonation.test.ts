import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { IMPERSONATION_VIEW_ONLY_ERROR_CODE } from "@magic-vault/shared";
import { Hono } from "hono";
import pg from "pg";

process.env.AUTH_PROVIDER = "neon";
process.env.DATABASE_URL = "postgres://user:password@localhost:1/unused";
process.env.NEON_AUTH_URL = "https://auth.example.com/neondb/auth";
process.env.WEB_URL = "https://app.example.com";
process.env.IMPERSONATION_SECRET = "test-impersonation-secret";

const STAFF_ID = "staff-1";
const CUSTOMER_ID = "customer-1";
const sessions = new Map<string, boolean | null>();
const recordedSessions: unknown[][] = [];

mock.method(pg.Pool.prototype, "query", async (query: { text: string; values?: unknown[] }, params?: unknown[]) => {
  const values = params ?? query.values ?? [];
  if (query.text.startsWith("insert into \"impersonation_audit\"")) {
    recordedSessions.push(values);
    return { rows: [["6b7f8a52-0f1e-4c3f-9a53-2f1d6a0c9b99"]] };
  }
  if (query.text.includes("from \"impersonation_audit\"")) {
    const guid = values[0] as string;
    return { rows: sessions.has(guid) ? [[STAFF_ID, CUSTOMER_ID, sessions.get(guid)]] : [] };
  }
  if (query.text.includes("SELECT role FROM neon_auth.user")) {
    return { rows: [{ role: values[0] === STAFF_ID ? "moderator" : "user" }] };
  }
  if (query.text.includes("SELECT name, email FROM neon_auth.user")) {
    return { rows: [{ name: null, email: `${values[0]}@example.com` }] };
  }
  return { rows: [] };
});

async function createApp() {
  const { requireAuth, signImpersonationToken } = await import("../src/middleware/auth");
  const app = new Hono();
  app.all("*", requireAuth, (c) => c.json({ success: true }));
  const send = async (guid: string, method: string, path: string) => {
    const { token } = await signImpersonationToken(STAFF_ID, CUSTOMER_ID, guid);
    return app.request(path, { method, headers: { Authorization: `Bearer ${token}` } });
  };
  return send;
}

test("a view-only session reads everything and changes nothing", async () => {
  const send = await createApp();
  const guid = "6b7f8a52-0f1e-4c3f-9a53-2f1d6a0c9b01";
  sessions.set(guid, false);
  assert.equal((await send(guid, "GET", "/collections")).status, 200);
  assert.equal((await send(guid, "POST", "/business/pricing-pipeline")).status, 200);
  assert.equal((await send(guid, "POST", "/admin/impersonate/stop")).status, 200);
  for (const [method, path] of [
    ["POST", "/collections"],
    ["PUT", "/org-settings"],
    ["PATCH", "/org-settings"],
    ["DELETE", "/collections/abc"],
    ["PUT", "/business/pricing-pipeline"],
    ["POST", "/business/pricing-pipeline/held"],
    ["POST", "/business/reprice/apply"],
    ["POST", "/collections/abc/cards/tags"],
    ["POST", "/admin/impersonate/customer-2"],
  ] as const) {
    const refused = await send(guid, method, path);
    assert.equal(refused.status, 409, `${method} ${path}`);
    assert.equal(((await refused.json()) as { errorCode: string }).errorCode, IMPERSONATION_VIEW_ONLY_ERROR_CODE);
  }
});

test("a session recorded without an access choice is view only", async () => {
  const send = await createApp();
  const guid = "6b7f8a52-0f1e-4c3f-9a53-2f1d6a0c9b02";
  sessions.set(guid, null);
  assert.equal((await send(guid, "PUT", "/org-settings")).status, 409);
});

test("an editing session can make changes", async () => {
  const send = await createApp();
  const guid = "6b7f8a52-0f1e-4c3f-9a53-2f1d6a0c9b03";
  sessions.set(guid, true);
  assert.equal((await send(guid, "PUT", "/org-settings")).status, 200);
});

test("editing needs the staff member's own password, and viewing doesn't", async (t) => {
  const { authProvider } = await import("../src/auth");
  const { startImpersonationRoute } = await import("../src/routes/impersonation/start");
  t.mock.method(authProvider, "verifyToken", async () => ({ sub: STAFF_ID }));
  const authRequests: { url: string; body: string; cookie: string | null }[] = [];
  let signedInUserId = STAFF_ID;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const body = String(init.body);
    authRequests.push({ url, body, cookie: new Headers(init.headers).get("cookie") });
    if (url.endsWith("/sign-out")) return Response.json({ success: true });
    if (!body.includes("right-password")) {
      return Response.json({ code: "INVALID_EMAIL_OR_PASSWORD" }, { status: 401 });
    }
    return Response.json(
      { user: { id: signedInUserId } },
      { headers: { "Set-Cookie": "session=abc; Path=/; HttpOnly" } },
    );
  });
  const start = async (body?: unknown) => {
    const response = await startImpersonationRoute.request(`/impersonate/${CUSTOMER_ID}`, {
      method: "POST",
      headers: { Authorization: "Bearer staff-token", "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return (await response.json()) as {
      success: boolean;
      errorCode?: string;
      data?: { allowsEdits: boolean };
    };
  };

  assert.equal((await start()).data?.allowsEdits, false);
  assert.equal(authRequests.length, 0);
  assert.equal((await start({ allowsEdits: true })).errorCode, "invalidPassword");
  assert.equal((await start({ allowsEdits: true, password: "wrong" })).errorCode, "invalidPassword");
  assert.equal(recordedSessions.length, 1);

  assert.equal((await start({ allowsEdits: true, password: "right-password" })).data?.allowsEdits, true);
  assert.equal(recordedSessions.length, 2);
  assert.equal(recordedSessions[0]?.includes(false), true);
  assert.equal(recordedSessions[1]?.includes(true), true);
  assert.deepEqual(authRequests.at(-1), {
    url: "https://auth.example.com/neondb/auth/sign-out",
    body: "{}",
    cookie: "session=abc",
  });
  assert.equal(JSON.parse(authRequests.at(-2)?.body ?? "{}").email, `${STAFF_ID}@example.com`);

  signedInUserId = "someone-else";
  assert.equal((await start({ allowsEdits: true, password: "right-password" })).errorCode, "invalidPassword");
  for (let attempt = 0; attempt < 6; attempt += 1) await start({ allowsEdits: true, password: "wrong" });
  assert.equal((await start({ allowsEdits: true, password: "right-password" })).errorCode, "tooManyAttempts");
  assert.equal((await start()).success, true);
});
