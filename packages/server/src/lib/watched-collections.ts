import { randomUUID } from "node:crypto";
import { STREAM_WATCHED_COLLECTIONS_MAX } from "@magic-vault/shared";
import { and, eq, inArray } from "drizzle-orm";
import { collections } from "../db/schema";
import { UUID_PATTERN } from "./constants/validation";
import type {
  OpenStream,
  WatchedCollections,
  WatchedCollectionsOptions,
} from "./interfaces/session-stream";
import { subscribeSession } from "./session-stream";

const openStreamsById = new Map<string, OpenStream>();

export function registerOpenStream(stream: OpenStream): { streamId: string; unregister: () => void } {
  const streamId = randomUUID();
  openStreamsById.set(streamId, stream);
  return { streamId, unregister: () => openStreamsById.delete(streamId) };
}

export function findOpenStream(streamId: string, userId: string): OpenStream | null {
  const stream = openStreamsById.get(streamId);
  return stream?.userId === userId ? stream : null;
}

export function createWatchedCollections({
  orgId,
  userId,
  displayName,
  write,
  run,
  prepareSessionLoader,
}: WatchedCollectionsOptions): WatchedCollections {
  const unsubscribeByGuid = new Map<string, () => void>();
  let latestChange = Promise.resolve();
  let isClosed = false;

  const subscribeLiveCollections = async (guids: string[]): Promise<string[]> => {
    const rows = await run((tx) =>
      tx
        .select({ guid: collections.guid })
        .from(collections)
        .where(
          and(eq(collections.orgId, orgId), eq(collections.isDeleted, false), inArray(collections.guid, guids)),
        ),
    );
    if (isClosed) return [];
    const liveGuids = rows.flatMap((row) => row.guid ?? []);
    for (const guid of liveGuids) {
      unsubscribeByGuid.set(
        guid,
        subscribeSession(guid, orgId, userId, displayName, (event, data, serializedData) =>
          write(`session:${guid}:${event}`, data, serializedData),
        ),
      );
    }
    return liveGuids;
  };

  const sendSessionInits = async (guids: string[]) => {
    const loadSession = await prepareSessionLoader();
    const remaining = [...guids];
    while (remaining.length > 0 && !isClosed) {
      let loadingGuid: string | undefined;
      try {
        await run(async (tx) => {
          while (remaining.length > 0 && !isClosed) {
            const guid = remaining.shift()!;
            loadingGuid = guid;
            const initial = await loadSession(tx, guid);
            if (initial) write(`session:${guid}:session_init`, initial);
          }
        });
      } catch (error) {
        if (!loadingGuid) throw error;
        console.error(`[stream] Failed to load session ${loadingGuid}:`, error);
      }
    }
  };

  const applyChange = async (guids: string[]) => {
    if (isClosed) return;
    const wanted = new Set(
      guids.filter((guid) => UUID_PATTERN.test(guid)).slice(0, STREAM_WATCHED_COLLECTIONS_MAX),
    );
    for (const [guid, unsubscribe] of unsubscribeByGuid) {
      if (wanted.has(guid)) continue;
      unsubscribeByGuid.delete(guid);
      unsubscribe();
    }
    const added = [...wanted].filter((guid) => !unsubscribeByGuid.has(guid));
    if (added.length === 0) return;
    const liveGuids = await subscribeLiveCollections(added);
    if (liveGuids.length > 0) await sendSessionInits(liveGuids);
  };

  return {
    watch(guids) {
      latestChange = latestChange
        .then(() => applyChange(guids))
        .catch((error: unknown) => console.error("[stream] Failed to change watched collections:", error));
      return latestChange;
    },
    close() {
      isClosed = true;
      for (const unsubscribe of unsubscribeByGuid.values()) unsubscribe();
      unsubscribeByGuid.clear();
    },
  };
}
