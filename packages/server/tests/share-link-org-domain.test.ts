import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_URL ??= "postgres://user:password@localhost:1/unused";
process.env.MONITOR_LINK_SECRET = "test-share-token-secret";

const GUID = "6b7f8a52-0f1e-4c3f-9a53-2f1d6a0c9b11";
const SUBJECT = "0d9c1f34-6a47-4a55-8a52-1c5f1b9f7e20";

test("short links open at a bare guid on an organization's domain only", async () => {
  const { shareLinkShortTarget } = await import("../src/lib/share-links");
  const row = {
    guid: GUID,
    orgId: "org-1",
    linkKind: "collection",
    subjectGuid: SUBJECT,
    subjectVersion: 1,
    purpose: "trade",
    showsPrices: true,
    showsScans: true,
    showsStats: true,
    requiresGuestContact: true,
    requiresGuestAccount: false,
    issuedAt: new Date(),
    expiresAt: new Date(Date.now() + 60_000),
    shortCode: "Ab12Cd34",
    isPublic: true,
  } as Parameters<typeof shareLinkShortTarget>[0];
  const pathOf = async (changes: Partial<typeof row>, origin: string | null) =>
    (await shareLinkShortTarget({ ...row, ...changes }, origin)).targetPath.split("?")[0];
  const origin = "https://demo.maultsorter.com";
  assert.equal(await pathOf({}, origin), `/${GUID}`);
  assert.equal(await pathOf({ isPublic: false }, origin), `/${SUBJECT}`);
  assert.equal(await pathOf({ linkKind: "storage" }, origin), `/${GUID}`);
  assert.equal(await pathOf({ linkKind: "card", isPublic: false }, origin), `/shared/card/${SUBJECT}`);
  assert.equal(await pathOf({}, null), `/watch/${GUID}`);
  assert.equal(await pathOf({ isPublic: false }, null), `/watch/${SUBJECT}`);
});
