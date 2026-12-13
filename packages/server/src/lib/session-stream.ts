import {
  COLLECTION_CARDS_CHANGED_THROTTLE_MS,
  PICK_LIST_CHANGED_THROTTLE_MS,
} from "./constants/timing";
import {
  invalidateOrgCardReadCaches,
  invalidateOrgReadCachesAfterNonScanCardChange,
  invalidateOrgReadCachesForEvent,
} from "./org-read-cache";
import type { SerializedSseData, SseWriter } from "./interfaces/sse";
import { notifyCustomersOfOrgEvent } from "./customer-stream";
import type {
  CollectionCardsChangedListener,
  SessionEntry,
  ViewerEntry,
  ViewerInfo,
} from "./interfaces/session-stream";
import type { CollectionsChangedEvent, PickList } from "@magic-vault/shared";
import { PICK_LIST_CHANGED_EVENT } from "@magic-vault/shared";

const sessions = new Map<string, SessionEntry>();
const orgWriters = new Map<string, Set<SseWriter>>();
const lastCollectionCardsChangedAt = new Map<string, number>();
const pendingCollectionCardsChanged = new Map<
  string,
  ReturnType<typeof setTimeout>
>();
const pendingCollectionCardsChangeIsOnlyScanSaves = new Map<string, boolean>();
const pendingCollectionCardsChangeGuids = new Map<string, Set<string>>();
const collectionCardsChangedListeners = new Set<CollectionCardsChangedListener>();

export function onCollectionCardsChanged(listener: CollectionCardsChangedListener): void {
  collectionCardsChangedListeners.add(listener);
}
const lastPickListChangedAt = new Map<string, number>();
const pendingPickListChanged = new Map<string, ReturnType<typeof setTimeout>>();

export function serializeSseDataOnce(data: unknown): SerializedSseData {
  let serialized: string | undefined;
  return () => (serialized ??= JSON.stringify(data));
}

export function emitToOrg(orgId: string, event: string, data: unknown) {
  invalidateOrgReadCachesForEvent(orgId, event, {
    isOnlyScanSaves: (data as CollectionsChangedEvent | null)?.onlyScanSaves === true,
  });
  notifyCustomersOfOrgEvent(orgId, event);
  const writers = orgWriters.get(orgId);
  if (!writers) return;
  const serializedData = serializeSseDataOnce(data);
  for (const writer of writers) {
    try {
      writer(event, data, serializedData);
    } catch {}
  }
}

export function emitCollectionCardsChanged(
  orgId: string,
  guid: string,
  cause: { isScanSave: boolean } = { isScanSave: false },
) {
  invalidateOrgCardReadCaches(orgId);
  if (!cause.isScanSave) invalidateOrgReadCachesAfterNonScanCardChange(orgId);
  for (const listener of collectionCardsChangedListeners) listener(orgId, cause);
  const changedGuids = pendingCollectionCardsChangeGuids.get(orgId) ?? new Set<string>();
  changedGuids.add(guid);
  pendingCollectionCardsChangeGuids.set(orgId, changedGuids);
  const isPending = pendingCollectionCardsChanged.has(orgId);
  pendingCollectionCardsChangeIsOnlyScanSaves.set(
    orgId,
    cause.isScanSave &&
      (!isPending ||
        pendingCollectionCardsChangeIsOnlyScanSaves.get(orgId) === true),
  );
  if (isPending) return;
  const sinceLastEmit =
    Date.now() - (lastCollectionCardsChangedAt.get(orgId) ?? 0);
  const emit = () => {
    const event: CollectionsChangedEvent = {
      guid,
      guids: [...(pendingCollectionCardsChangeGuids.get(orgId) ?? [guid])],
      onlyScanSaves:
        pendingCollectionCardsChangeIsOnlyScanSaves.get(orgId) === true,
    };
    pendingCollectionCardsChanged.delete(orgId);
    pendingCollectionCardsChangeGuids.delete(orgId);
    pendingCollectionCardsChangeIsOnlyScanSaves.delete(orgId);
    lastCollectionCardsChangedAt.set(orgId, Date.now());
    emitToOrg(orgId, "collections_changed", event);
  };
  if (sinceLastEmit >= COLLECTION_CARDS_CHANGED_THROTTLE_MS) {
    emit();
    return;
  }
  pendingCollectionCardsChanged.set(
    orgId,
    setTimeout(emit, COLLECTION_CARDS_CHANGED_THROTTLE_MS - sinceLastEmit),
  );
}

/**
 * Push a bin's pick list to every open tab, throttled per bin so the sorter's
 * per-card found updates never flood the stream.
 */
export function emitPickListChanged(
  orgId: string,
  binGuid: string,
  pickList: PickList,
) {
  if (pendingPickListChanged.has(binGuid)) return;
  const sinceLastEmit = Date.now() - (lastPickListChangedAt.get(binGuid) ?? 0);
  const emit = () => {
    pendingPickListChanged.delete(binGuid);
    lastPickListChangedAt.set(binGuid, Date.now());
    emitToOrg(orgId, PICK_LIST_CHANGED_EVENT, { binGuid, pickList });
  };
  if (sinceLastEmit >= PICK_LIST_CHANGED_THROTTLE_MS) {
    emit();
    return;
  }
  pendingPickListChanged.set(
    binGuid,
    setTimeout(emit, PICK_LIST_CHANGED_THROTTLE_MS - sinceLastEmit),
  );
}

function broadcastViewers(guid: string, session: SessionEntry) {
  const viewers = Array.from(session.viewers).map(
    ({ userId, displayName }) => ({ userId, displayName }),
  );
  const serializedViewers = serializeSseDataOnce({ viewers });
  for (const entry of session.viewers) {
    try {
      entry.writer("viewers_updated", { viewers }, serializedViewers);
    } catch {}
  }
  emitToOrg(session.orgId, "live_count", { guid, count: session.viewers.size });
  emitToOrg(session.orgId, "session_viewers", { guid, viewers });
}

export function subscribeSession(
  guid: string,
  orgId: string,
  userId: string,
  displayName: string,
  writer: SseWriter,
): () => void {
  let session = sessions.get(guid);
  if (!session) {
    session = { orgId, viewers: new Set() };
    sessions.set(guid, session);
  }
  if (session.orgId !== orgId) return () => {};
  const entry: ViewerEntry = { userId, displayName, writer };
  session.viewers.add(entry);
  broadcastViewers(guid, session);

  return () => {
    session!.viewers.delete(entry);
    if (session!.viewers.size === 0) {
      sessions.delete(guid);
      emitToOrg(session!.orgId, "live_count", { guid, count: 0 });
      emitToOrg(session!.orgId, "session_viewers", { guid, viewers: [] });
    } else {
      broadcastViewers(guid, session!);
    }
  };
}

export function emitToSession(
  orgId: string,
  guid: string,
  event: string,
  data: unknown,
): void {
  const session = sessions.get(guid);
  if (!session || session.orgId !== orgId) return;
  const serializedData = serializeSseDataOnce(data);
  for (const entry of session.viewers) {
    try {
      entry.writer(event, data, serializedData);
    } catch {}
  }
}

export function sessionListenerCount(guid: string): number {
  return sessions.get(guid)?.viewers.size ?? 0;
}

export function getSessionViewers(guid: string): ViewerInfo[] {
  return Array.from(sessions.get(guid)?.viewers ?? []).map(
    ({ userId, displayName }) => ({ userId, displayName }),
  );
}

export function getLiveCountsForGuids(guids: string[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const guid of guids) {
    const n = sessionListenerCount(guid);
    if (n > 0) result[guid] = n;
  }
  return result;
}

export function getSessionViewersForGuids(
  guids: string[],
): Record<string, ViewerInfo[]> {
  const result: Record<string, ViewerInfo[]> = {};
  for (const guid of guids) {
    const viewers = getSessionViewers(guid);
    if (viewers.length > 0) result[guid] = viewers;
  }
  return result;
}

export function subscribeOrgEvents(
  orgId: string,
  writer: SseWriter,
): () => void {
  let writers = orgWriters.get(orgId);
  if (!writers) {
    writers = new Set();
    orgWriters.set(orgId, writers);
  }
  writers.add(writer);
  return () => {
    writers!.delete(writer);
    if (writers!.size === 0) orgWriters.delete(orgId);
  };
}
