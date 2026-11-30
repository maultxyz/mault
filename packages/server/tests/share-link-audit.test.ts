import assert from "node:assert/strict";
import { test } from "node:test";
import { shareLinkAuditEntry } from "../src/lib/audit/share-link-audit";

const subject = {
  subjectGuid: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  collectionId: null,
  storageLocationId: null,
  collectionCardId: null,
};

test("card share links are recorded on the card so its activity timeline shows them", () => {
  const entry = shareLinkAuditEntry({ ...subject, linkKind: "card", collectionCardId: 9 }, "created", { linkGuid: "link-1" });
  assert.deepEqual(entry, {
    entityType: "collectionCard",
    entityId: 9,
    action: "card.shareLinkCreated",
    after: { linkGuid: "link-1" },
  });
});

test("collection and storage share links are recorded on their collection or location", () => {
  const collectionEntry = shareLinkAuditEntry({ ...subject, linkKind: "collection", collectionId: 3 }, "revoked", { linkGuid: "link-2" });
  assert.equal(collectionEntry.entityType, "collection");
  assert.equal(collectionEntry.entityId, 3);
  assert.equal(collectionEntry.action, "shareLink.revoked");
  assert.deepEqual(collectionEntry.before, { linkGuid: "link-2" });
  const storageEntry = shareLinkAuditEntry({ ...subject, linkKind: "storage", storageLocationId: 5 }, "created", { linkGuid: "link-3" });
  assert.equal(storageEntry.entityType, "storageLocation");
  assert.equal(storageEntry.entityId, 5);
  assert.equal(storageEntry.action, "shareLink.created");
});
