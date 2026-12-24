import { pricesSyncedRequestSchema } from "@magic-vault/shared";
import { Hono } from "hono";
import type {
  SyncCardBody,
  SyncStartBody,
} from "../../lib/interfaces/sync-job";
import type { SyncApiKeyEnv } from "../../lib/interfaces/sync-api-keys";
import { SYNC_API_KEY_PERMISSION_DENIED_MESSAGES } from "../../lib/constants/sync-api-keys";
import {
  PRICES_SYNCED_INVALID_MESSAGE,
  PRICES_SYNCED_TOO_SOON_MESSAGE,
} from "../../lib/constants/price-sync-follow-up";
import { followUpOnSyncedPrices, priceSyncFollowUpStatus } from "../../lib/price-sync-follow-up";
import {
  hasSyncApiKeyPermission,
  syncStartPermissionFor,
} from "../../lib/sync-api-key-permissions";
import { cancelSync, getStatus, SYNC_SOURCES } from "../../lib/sync-job";
import {
  requestSyncStart,
  toSyncStartRequest,
} from "../../lib/sync-job/start-request";
import {
  requireSyncApiKey,
  requireSyncApiKeyPermission,
} from "../../middleware/sync-api-key";
import { syncOneCard } from "../admin/shared";

const router = new Hono<SyncApiKeyEnv>()
  .use(requireSyncApiKey)
  .get("/sync", (c) => c.json({ success: true, data: getStatus() }))
  .get("/sync/sources", (c) =>
    c.json({
      success: true,
      data: Object.values(SYNC_SOURCES).map((source) => ({
        gameKey: source.gameKey,
        label: source.label,
        languages: source.languages,
      })),
    }),
  )
  .post("/sync", async (c) => {
    const body = await c.req.json<SyncStartBody>().catch(() => ({}));
    const request = {
      ...toSyncStartRequest(body),
      vectorizeOn: "server" as const,
    };
    const requiredPermission = syncStartPermissionFor(request.forceResync);
    if (
      !hasSyncApiKeyPermission(
        c.get("syncApiKeyPermissions"),
        requiredPermission,
      )
    ) {
      return c.json(
        {
          success: false,
          message: SYNC_API_KEY_PERMISSION_DENIED_MESSAGES[requiredPermission],
        },
        403,
      );
    }
    if (getStatus().status === "running") {
      return c.json(
        { success: false, message: "A sync is already running." },
        409,
      );
    }
    const outcome = await requestSyncStart(undefined, request);
    if (!outcome.success) {
      return c.json(
        { success: false, message: outcome.message },
        outcome.status,
      );
    }
    console.info(
      `[sync-api] ${c.get("syncApiKeyName")} started a ${request.forceResync ? "force resync" : "sync"} of ${request.gameKey} (${request.lang})`,
    );
    return c.json({ success: true, data: getStatus() });
  })
  .delete("/sync", requireSyncApiKeyPermission("sync_cancel"), (c) => {
    cancelSync();
    return c.json({ success: true, data: getStatus() });
  })
  .get("/prices-synced", requireSyncApiKeyPermission("prices_synced"), async (c) =>
    c.json({ success: true, data: await priceSyncFollowUpStatus() }),
  )
  .post("/prices-synced", requireSyncApiKeyPermission("prices_synced"), async (c) => {
    const parsed = pricesSyncedRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ success: false, message: PRICES_SYNCED_INVALID_MESSAGE }, 400);
    const acceptance = await followUpOnSyncedPrices(new Date(parsed.data.syncedAt));
    if (!acceptance.isAccepted) {
      c.header("Retry-After", String(Math.ceil(acceptance.retryAfterMs / 1000)));
      return c.json({ success: false, message: PRICES_SYNCED_TOO_SOON_MESSAGE }, 429);
    }
    const { queuedOrgCount } = acceptance;
    console.info(`[sync-api] ${c.get("syncApiKeyName")} reported new prices: ${queuedOrgCount} organizations queued.`);
    return c.json({ success: true, data: { queuedOrgCount } }, 202);
  })
  .post(
    "/cards/sync",
    requireSyncApiKeyPermission("sync_card"),
    async (c) => {
      const body: SyncCardBody = await c.req
        .json<SyncCardBody>()
        .catch(() => ({}));
      const cardId = body.cardId?.trim();
      if (!body.gameKey || !cardId) {
        return c.json(
          { success: false, message: "gameKey and cardId are required." },
          400,
        );
      }
      const result = await syncOneCard(body.gameKey, cardId, body.lang || "en");
      if (!result.success) {
        return c.json(
          { success: false, message: result.message },
          result.status,
        );
      }
      return c.json({ success: true, message: result.message });
    },
  );

export { router as syncApiRouter };
