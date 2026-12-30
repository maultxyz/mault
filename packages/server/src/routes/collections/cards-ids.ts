import { Hono } from "hono";
import { authQuery } from "../../db";
import {
  COLLECTION_CARD_IDS_CACHE_MAX_ENTRIES,
  COLLECTION_CARD_IDS_CACHE_TTL_MS,
} from "../../lib/constants/collection-read-caches";
import { FULL_CARD_LIST_QUEUE_FULL_MESSAGE } from "../../lib/constants/org-request-queues";
import type { CollectionCardIdsResult } from "../../lib/interfaces/collections";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { cardIdListQueue } from "../../lib/org-request-queue";
import { cardQueryParamsForConditionScaleAudience } from "../../lib/condition-scale";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  findCardsCollection,
  loadCardIds,
  parseCardsQuery,
} from "./cards-query";

const collectionCardIdsCache = createOrgReadCache<CollectionCardIdsResult | null>(
  "collection-card-ids",
  COLLECTION_CARD_IDS_CACHE_TTL_MS,
  COLLECTION_CARD_IDS_CACHE_MAX_ENTRIES,
);

export const collectionCardIdsRoute = new Hono<AppEnv>().get(
  "/:guid/cards/ids",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const query = parseCardsQuery(await cardQueryParamsForConditionScaleAudience(c));
    const jwtClaims = c.get("jwtClaims");
    const result = await collectionCardIdsCache.get(
      orgId,
      JSON.stringify([guid, query]),
      () =>
        cardIdListQueue.tryRun(orgId, () =>
          authQuery(jwtClaims, async (tx): Promise<CollectionCardIdsResult> => {
            const collection = await findCardsCollection(tx, guid, orgId);
            if (!collection)
              return { success: false, message: "Collection not found." };
            return { success: true, data: await loadCardIds(tx, collection, query) };
          }),
        ) ?? Promise.resolve(null),
    );
    if (!result) {
      return c.json({ success: false, message: FULL_CARD_LIST_QUEUE_FULL_MESSAGE }, 429);
    }
    return c.json(result);
  },
);
