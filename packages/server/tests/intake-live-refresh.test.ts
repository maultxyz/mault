import assert from "node:assert/strict";
import { test } from "node:test";
import {
  collectionsChangedEventTouchesOpenIntakeLots,
  type CollectionsChangedEvent,
} from "@magic-vault/shared";
import { COLLECTION_CARDS_CHANGED_THROTTLE_MS } from "../src/lib/constants/timing";
import { emitCollectionCardsChanged, subscribeOrgEvents } from "../src/lib/session-stream";

const openLot = { status: "open" as const, collectionGuid: "intake-collection" };
const acceptedLot = { status: "accepted" as const, collectionGuid: "accepted-collection" };

test("scan saves elsewhere in the org never refresh open intake lots", () => {
  assert.equal(
    collectionsChangedEventTouchesOpenIntakeLots({ guids: ["other-collection"], onlyScanSaves: true }, [openLot]),
    false,
  );
  assert.equal(
    collectionsChangedEventTouchesOpenIntakeLots({ guids: ["accepted-collection"] }, [acceptedLot]),
    false,
  );
});

test("changes to an open lot's collection or untargeted changes refresh intake lots", () => {
  assert.equal(
    collectionsChangedEventTouchesOpenIntakeLots({ guids: ["other-collection", "intake-collection"] }, [openLot]),
    true,
  );
  assert.equal(collectionsChangedEventTouchesOpenIntakeLots({ guid: "intake-collection" }, [openLot]), true);
  assert.equal(collectionsChangedEventTouchesOpenIntakeLots({}, []), true);
  assert.equal(collectionsChangedEventTouchesOpenIntakeLots(null, [openLot]), true);
});

test("throttled card change events list every collection changed in the window", async () => {
  const orgId = "org-intake-live-refresh";
  const events: CollectionsChangedEvent[] = [];
  const unsubscribe = subscribeOrgEvents(orgId, (event, data) => {
    if (event === "collections_changed") events.push(data as CollectionsChangedEvent);
  });
  emitCollectionCardsChanged(orgId, "first", { isScanSave: true });
  emitCollectionCardsChanged(orgId, "second", { isScanSave: true });
  emitCollectionCardsChanged(orgId, "intake-collection", { isScanSave: true });
  await new Promise((resolve) => setTimeout(resolve, COLLECTION_CARDS_CHANGED_THROTTLE_MS + 100));
  unsubscribe();
  assert.deepEqual(events[0].guids, ["first"]);
  assert.deepEqual(events[1].guids, ["second", "intake-collection"]);
  assert.equal(events[1].onlyScanSaves, true);
});
