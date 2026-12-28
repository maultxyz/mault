import assert from "node:assert/strict";
import { test } from "node:test";
import { shareLinkUpdateRequestSchema } from "@magic-vault/shared";
import { shareLinkSettingsAuditEntry } from "../src/lib/audit/share-link-audit";
import { shareLinkSettingsChange } from "../src/lib/share-link-settings";

const everythingAllowed = { allowsLabels: true, allowsStatsVisibility: true, allowsShortDomain: true };

test("an edit only changes the settings the request names", () => {
  assert.deepEqual(shareLinkSettingsChange({ showPrices: false }, everythingAllowed), { showsPrices: false });
  assert.deepEqual(shareLinkSettingsChange({}, everythingAllowed), {});
});

test("an emptied label is stored as no label", () => {
  const request = shareLinkUpdateRequestSchema.parse({ label: "   " });
  assert.deepEqual(shareLinkSettingsChange(request, everythingAllowed), { label: null });
});

test("settings behind a switched off feature are left alone", () => {
  const change = shareLinkSettingsChange(
    { label: "Trade night", showsStats: false, shortDomain: null, requireGuestAccount: true },
    { allowsLabels: false, allowsStatsVisibility: false, allowsShortDomain: false },
  );
  assert.deepEqual(change, { requiresGuestAccount: true });
});

test("a link's type, expiry and visibility can't be edited", () => {
  const request = shareLinkUpdateRequestSchema.parse({ purpose: "trade", expiresInDays: 90, isPublic: true });
  assert.deepEqual(request, {});
});

test("edits are recorded on the shared collection with what changed", () => {
  const entry = shareLinkSettingsAuditEntry(
    { linkKind: "collection", subjectGuid: "subject", collectionId: 3, storageLocationId: null, collectionCardId: null },
    { showsPrices: true },
    { showsPrices: false },
  );
  assert.equal(entry.entityType, "collection");
  assert.equal(entry.entityId, 3);
  assert.equal(entry.action, "shareLink.updated");
  assert.deepEqual(entry.before, { showsPrices: true });
  assert.deepEqual(entry.after, { showsPrices: false });
});
