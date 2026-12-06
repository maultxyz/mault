import { collectionCsvExportRequestSchema } from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { buildCardExport, csvResponse } from "../../lib/card-export";
import { FULL_CARD_LIST_QUEUE_FULL_MESSAGE } from "../../lib/constants/org-request-queues";
import { cardExportQueue } from "../../lib/org-request-queue";
import { loadOrgPricing } from "../../lib/price-source";
import {
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import {
  findCardsCollection,
  loadAllCards,
  loadStoredCardCount,
  parseScanIds,
} from "./cards-query";

export const exportCollectionCardsRoute = new Hono<AppEnv>()
  .post("/:guid/cards/csv-export", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const input = collectionCsvExportRequestSchema.safeParse(
      await c.req.json().catch(() => ({})),
    );
    if (!input.success) {
      return c.json({ success: false, message: "Invalid export request." }, 400);
    }
    const queuedExport = cardExportQueue.tryRun(c.get("orgId"), async () => {
      const loaded = await authQuery(c.get("jwtClaims"), async (tx) => {
        const collection = await findCardsCollection(
          tx,
          c.req.param("guid"),
          c.get("orgId"),
        );
        if (!collection) return null;
        return {
          collection,
          cards: await loadAllCards(tx, collection, input.data.scanIds),
          pricing: await loadOrgPricing(tx, c.get("orgId")),
        };
      });
      if (!loaded) return null;
      const { collection, cards, pricing } = loaded;
      return buildCardExport({
        format: input.data.format,
        combineDuplicates: input.data.combineDuplicates,
        cards,
        gameKeys: [collection.gameKey],
        game: collection.gameKey
          ? {
              key: collection.gameKey,
              name: collection.gameName ?? collection.gameKey,
              fieldDefinitions: collection.fieldDefinitions,
            }
          : null,
        exportName: collection.name,
        pricing,
      });
    });
    if (!queuedExport) {
      return c.json({ success: false, message: FULL_CARD_LIST_QUEUE_FULL_MESSAGE }, 429);
    }
    const result = await queuedExport;
    if (!result) {
      return c.json({ success: false, message: "Collection not found." }, 404);
    }
    if (!result.success) return c.json(result, 400);
    return csvResponse(c, result.csv, result.filename);
  })
  .post("/:guid/cards/stored-count", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const scanIds = parseScanIds(await c.req.json().catch(() => ({})));
    if (!scanIds) {
      return c.json({ success: false, message: "Invalid card ids." }, 400);
    }
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const collection = await findCardsCollection(
        tx,
        c.req.param("guid"),
        c.get("orgId"),
      );
      if (!collection)
        return { success: false, message: "Collection not found." };

      return {
        success: true,
        data: {
          storedCount: await loadStoredCardCount(tx, collection.id, scanIds),
        },
      };
    });
    return c.json(result);
  });
