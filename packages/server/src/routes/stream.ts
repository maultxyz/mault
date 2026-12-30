import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { streamSSE } from "hono/streaming";
import { findOrgAccessLock } from "../lib/org-access-lock";
import { authReadQuery, publicReadQuery } from "../db";
import { collections } from "../db/schema";
import {
  MAX_TIMER_DELAY_MS,
  MONITOR_LINK_GUEST_NAME,
  MONITOR_LINK_GUEST_SESSION_EVENTS,
} from "../lib/constants/auth";
import {
  trackMonitorLinkStream,
  verifyMonitorLink,
} from "../lib/monitor-links";
import {
  DEPLOY_STATUS_EVENT,
  MACHINES_INIT_EVENT,
  ORG_ACCESS_LOCK_HTTP_STATUS,
  STREAM_READY_EVENT,
  streamWatchRequestSchema,
} from "@magic-vault/shared";
import {
  loadActiveDeployNotice,
  subscribeDeployNotice,
} from "../lib/deploy-notice";
import { getLocksForGuids } from "../lib/scan-lock";
import { subscribeCustomerEvents } from "../lib/customer-stream";
import { listMachineStatuses } from "../lib/machine-status";
import {
  getLiveCountsForGuids,
  getSessionViewers,
  getSessionViewersForGuids,
  subscribeOrgEvents,
  subscribeSession,
} from "../lib/session-stream";
import { subscribeSSE } from "../lib/sync-job";
import { startSseHeartbeat } from "../lib/sse-heartbeat";
import {
  findOrgMembership,
  getUserDisplayName,
  isPlatformStaff,
  requireAuth,
  verifyRequestToken,
  type AppEnv,
} from "../middleware/auth";
import { loadStoredCollectionCardCounts } from "../lib/collection-card-stats";
import { loadSessionInitWithStoredCardCount, querySessionInit } from "./session-init";
import type { SseWriter } from "../lib/interfaces/sse";
import {
  pricesForShareLink,
  scansForShareLink,
  withoutMonitorLinkGuestHiddenFields,
} from "../lib/share-link-pricing";
import { rejectWhenShareLinkRateLimited } from "../lib/share-link-rate-limit";
import { recordPublicRouteUsage } from "../lib/api-usage";
import { MONITOR_LINK_STREAM_USAGE_ENDPOINT } from "../lib/constants/api-keys";
import {
  MONITOR_LINK_STREAM_RETRY_MIN_MS,
  MONITOR_LINK_STREAM_RETRY_SPREAD_MS,
  STREAM_CONNECTION_LIMIT_MESSAGE,
  STREAM_NOT_FOUND_MESSAGE,
  STREAM_WATCH_INVALID_MESSAGE,
} from "../lib/constants/sse";
import { claimUserStream } from "../lib/stream-connections";
import {
  createWatchedCollections,
  findOpenStream,
  registerOpenStream,
} from "../lib/watched-collections";

async function streamMonitorLink(c: Context<AppEnv>, shareToken: string) {
  const rateLimited = rejectWhenShareLinkRateLimited(c, shareToken);
  recordPublicRouteUsage(MONITOR_LINK_STREAM_USAGE_ENDPOINT, !!rateLimited);
  if (rateLimited) return rateLimited;
  const claims = await verifyMonitorLink(shareToken);
  if (!claims) return c.json({ success: false, message: "Unauthorized" }, 401);
  const { collectionGuid: guid, orgId } = claims;

  return streamSSE(c, async (stream) => {
    let close: () => void = () => {};
    const closed = new Promise<void>((resolve) => {
      close = resolve;
      stream.onAbort(resolve);
    });
    const write = (event: string, data: unknown) => {
      stream
        .writeSSE({
          event,
          data: JSON.stringify(
            scansForShareLink(
              pricesForShareLink(withoutMonitorLinkGuestHiddenFields(data), claims.showsPrices),
              claims.showsScans,
            ),
          ),
        })
        .catch(() => {});
    };
    const sessionWrite = (event: string, data: unknown) => {
      if (!MONITOR_LINK_GUEST_SESSION_EVENTS.has(event)) return;
      write(`session:${guid}:${event}`, data);
    };

    const retryMs = MONITOR_LINK_STREAM_RETRY_MIN_MS + Math.random() * MONITOR_LINK_STREAM_RETRY_SPREAD_MS;
    stream.write(`retry: ${Math.round(retryMs)}\n\n`).catch(() => {});

    const unsubs = [
      subscribeSession(
        guid,
        orgId,
        `guest:${randomUUID()}`,
        MONITOR_LINK_GUEST_NAME,
        sessionWrite,
      ),
      trackMonitorLinkStream(guid, () => close()),
      startSseHeartbeat(stream),
    ];
    const expiryTimer = setTimeout(
      () => close(),
      Math.min(
        Math.max(0, claims.expiresAt.getTime() - Date.now()),
        MAX_TIMER_DELAY_MS,
      ),
    );

    try {
      const initial = await loadSessionInitWithStoredCardCount(
        publicReadQuery,
        guid,
        orgId,
        [],
      );
      if (initial) write(`session:${guid}:session_init`, initial);
    } catch (err) {
      console.error(`[stream] Failed to load shared session ${guid}:`, err);
    }

    await closed;
    clearTimeout(expiryTimer);
    for (const unsub of unsubs) unsub();
  });
}

export const streamRoute = new Hono<AppEnv>().get("/", async (c) => {
  const shareToken = c.req.query("share");
  if (shareToken) return streamMonitorLink(c, shareToken);

  const token = c.req.query("token");
  const orgId = c.req.query("orgId");
  const guidsParam = c.req.query("guids");
  const watchGuids = guidsParam ? guidsParam.split(",").filter(Boolean) : [];

  if (!token) return c.json({ success: false, message: "Unauthorized" }, 401);

  const payload = await verifyRequestToken(token);
  if (!payload?.sub)
    return c.json({ success: false, message: "Unauthorized" }, 401);
  const userId = payload.sub;

  if (orgId) {
    const member = await findOrgMembership(userId, orgId);
    if (!member) return c.json({ success: false, message: "Forbidden" }, 403);
    const accessLock = await findOrgAccessLock({
      orgId,
      userId,
      orgRole: member.role,
      isStaff: await isPlatformStaff(userId),
    });
    if (accessLock) return c.json(accessLock, ORG_ACCESS_LOCK_HTTP_STATUS);
  }

  const jwtClaims = orgId
    ? JSON.stringify({ sub: userId, role: "authenticated", org_id: orgId })
    : null;
  const displayName = await getUserDisplayName(userId);
  const releaseUserStream = claimUserStream(userId);
  if (!releaseUserStream) {
    return c.json({ success: false, message: STREAM_CONNECTION_LIMIT_MESSAGE }, 429);
  }

  return streamSSE(c, async (stream) => {
    const aborted = new Promise<void>((resolve) => stream.onAbort(resolve));
    stream.onAbort(releaseUserStream);
    const write: SseWriter = (event, data, serializedData) => {
      stream
        .writeSSE({ event, data: serializedData?.() ?? JSON.stringify(data) })
        .catch(() => {});
    };

    const unsubs: Array<() => void> = [
      releaseUserStream,
      subscribeSSE((event, data) =>
        write(event === "error" ? "sync_error" : event, data),
      ),
      subscribeDeployNotice(write),
      startSseHeartbeat(stream),
    ];

    let streamClosed = false;
    subscribeCustomerEvents(userId, write)
      .then((unsubscribe) => {
        if (streamClosed) unsubscribe();
        else unsubs.push(unsubscribe);
      })
      .catch((err) => console.error("[stream] Failed to watch customer items:", err));

    loadActiveDeployNotice()
      .then((notice) => write(DEPLOY_STATUS_EVENT, notice))
      .catch((err) => console.error("[stream] Failed to load deploy notice:", err));

    if (orgId) {
      unsubs.push(subscribeOrgEvents(orgId, write));
      const watched = createWatchedCollections({
        orgId,
        userId,
        displayName,
        write,
        run: (callback) => authReadQuery(jwtClaims!, callback),
        prepareSessionLoader: async () => {
          const storedCardCounts = await loadStoredCollectionCardCounts(orgId);
          return (tx, guid) =>
            querySessionInit(
              tx,
              guid,
              orgId,
              getSessionViewers(guid),
              (collectionId) => storedCardCounts.get(collectionId) ?? null,
            );
        },
      });
      const { streamId, unregister } = registerOpenStream({ userId, watched });
      unsubs.push(unregister, watched.close);

      try {
        const guids = await authReadQuery(jwtClaims!, async (tx) =>
          tx
            .select({ guid: collections.guid })
            .from(collections)
            .where(
              and(
                eq(collections.orgId, orgId),
                eq(collections.isDeleted, false),
              ),
            ),
        );
        const orgGuids = guids.map((r) => r.guid!).filter(Boolean);
        write("lock_init", { locks: getLocksForGuids(orgGuids) });
        write(MACHINES_INIT_EVENT, { machines: listMachineStatuses(orgId) });
        write("live_init", {
          counts: getLiveCountsForGuids(orgGuids),
          viewers: getSessionViewersForGuids(orgGuids),
        });
      } catch (err) {
        console.error("[stream] Failed to load the organization's live state:", err);
      }

      void watched.watch(watchGuids);
      write(STREAM_READY_EVENT, { streamId });
    }

    await aborted;
    streamClosed = true;
    for (const unsub of unsubs) unsub();
  });
}).post("/:streamId/watch", requireAuth, async (c) => {
  const parsed = streamWatchRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ success: false, message: STREAM_WATCH_INVALID_MESSAGE }, 400);
  const stream = findOpenStream(c.req.param("streamId"), c.get("userId"));
  if (!stream) return c.json({ success: false, message: STREAM_NOT_FOUND_MESSAGE }, 404);
  void stream.watched.watch(parsed.data.guids);
  return c.json({ success: true });
});
