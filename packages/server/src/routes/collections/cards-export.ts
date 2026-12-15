import { collectionCsvExportRequestSchema, customExportTemplateGuid } from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { buildCardExport, csvResponse } from "../../lib/card-export";
import {
  isCsvExportTemplatesEnabledFor,
  loadCsvExportTemplateForFormat,
} from "../../lib/csv-export-templates";
import { FULL_CARD_LIST_QUEUE_FULL_MESSAGE } from "../../lib/constants/org-request-queues";
import { cardExportQueue } from "../../lib/org-request-queue";
import { loadOrgPricing } from "../../lib/price-source";
import { TCGPLAYER_EXPORT_FORMAT } from "../../lib/constants/tcgplayer-export";
import { exportFormatListsPrices, loadExportListingPrices } from "../../lib/export-listing-prices";
import { loadTcgplayerExportListing, recordTcgplayerExportListing } from "../../lib/tcgplayer-export";
import {
  isPlatformStaff,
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
    const isCustomFormat = customExportTemplateGuid(input.data.format) !== null;
    const isStaff =
      (input.data.format === TCGPLAYER_EXPORT_FORMAT || isCustomFormat || exportFormatListsPrices(input.data.format)) &&
      (await isPlatformStaff(c.get("userId")));
    const loadsCustomTemplate =
      isCustomFormat && isCsvExportTemplatesEnabledFor(c.get("orgId"), isStaff);
    const queuedExport = cardExportQueue.tryRun(c.get("orgId"), async () => {
      const loaded = await authQuery(c.get("jwtClaims"), async (tx) => {
        const collection = await findCardsCollection(
          tx,
          c.req.param("guid"),
          c.get("orgId"),
        );
        if (!collection) return null;
        const customTemplate = loadsCustomTemplate
          ? await loadCsvExportTemplateForFormat(tx, c.get("orgId"), input.data.format)
          : null;
        const cards = await loadAllCards(tx, collection, input.data.scanIds);
        const pricing = await loadOrgPricing(tx, c.get("orgId"));
        const tcgplayerListing = await loadTcgplayerExportListing(tx, {
          orgId: c.get("orgId"),
          isStaff,
          format: input.data.format,
          cards,
          pricing,
        });
        const listingPricesByEntryKey =
          tcgplayerListing?.pricesByEntryKey ??
          (await loadExportListingPrices(tx, {
            orgId: c.get("orgId"),
            isStaff,
            format: input.data.format,
            cards,
            pricing,
          }));
        return { collection, customTemplate, cards, pricing, tcgplayerListing, listingPricesByEntryKey };
      });
      if (!loaded) return null;
      const { collection, customTemplate, cards, pricing, tcgplayerListing, listingPricesByEntryKey } = loaded;
      const exported = await buildCardExport({
        format: input.data.format,
        customTemplate,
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
        listingPricesByEntryKey,
      });
      if (exported.success && tcgplayerListing) await recordTcgplayerExportListing(c, tcgplayerListing);
      return exported;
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
