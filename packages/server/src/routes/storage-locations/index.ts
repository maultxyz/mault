import { cardWithStoredPricesSql } from "../../lib/card-price-sql";
import {
  STORAGE_CARDS_PAGE_SIZE,
  STORAGE_CARDS_PAGE_SIZE_MAX,
  STORAGE_LOCATION_NAME_MAX_LENGTH,
  STORAGE_LOCATION_NAME_TAKEN_MESSAGE,
  STORAGE_LOCATION_SERIES_COUNT_MAX,
  STORAGE_LOCATION_SERIES_START_MAX,
  storageLocationSeriesNames,
  type StorageLabelLink,
  type StorageLocationBulkResult,
  type StorageLocationSeriesResult,
  STORAGE_MOVE_CARDS_MAX,
  BULK_SCAN_IDS_MAX,
  STORAGE_SEARCH_QUERY_MAX_LENGTH,
  STORAGE_SEARCH_RESULT_LIMIT,
  customExportTemplateGuid,
  normalizePickListEntries,
  storageLocationCsvExportRequestSchema,
  storagePickListRequestSchema,
  toCardCondition,
  type FieldMeta,
  type StorageLocationPage,
  parseStorageLocationSort,
  STORAGE_LOCATION_SORT_PARAM,
  STORAGE_LOCATION_SUMMARY_PARAM,
  type PlayingCardWithDistance,
  type StorageLocation,
  type StorageLocationCard,
  type StorageLocationCardContext,
  type StorageLocationCardPage,
  type StorageLocationCardReference,
  type StorageLocationCardsSummary,
  type StorageRemoveCardsResult,
  SORTABLE_FIELD_TYPES,
  cardFilterableFields,
  type StorageLocationSearchResult,
  type BulkJobQueued,
  type MoveCardsToCollectionResult,
  LOCATION_HOLDS_PRIVATE_CARDS_ERROR_CODE,
} from "@magic-vault/shared";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  BulkJobStarter,
  isLargeBulkAction,
  runsLargeBulkActionsInBackground,
  runsQueuedOperations,
} from "../../lib/bulk-jobs/queue";
import { randomUUID } from "node:crypto";
import { storageLocationLimitReachedResult } from "../../lib/storage-location-limit";
import {
  ensureStorageLabelLinks,
  forgetDeletedStorageLocationLinks,
  releaseDeletedStorageLocationLinks,
} from "../../lib/storage-label-links";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { auditedQuery } from "../../lib/audit/audited-query";
import { withCardAudit } from "../../lib/audit/card-changes";
import {
  collectionCards,
  collections,
  games,
  storageLocations,
} from "../../db/schema";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { parsePageParams, resolvePageWindow } from "../../lib/paging";
import {
  moveCardsToLocation,
  moveCollectionToLocation,
} from "../../lib/storage-locations";
import { recordCardsStoredWebhookEvents } from "../../lib/webhooks/event-outbox";
import { hydrateSavedCards } from "../../lib/saved-cards";
import { canViewCardCosts } from "../../lib/business-access";
import { emitToSession } from "../../lib/session-stream";
import { uuidArraySql } from "../../lib/sql-arrays";
import { containsLikePattern } from "../../lib/sql-like";
import { buildCardExport, cardExportResponse } from "../../lib/card-export";
import {
  acceptsCardmarketConditions,
  cardQueryParamsForConditionScaleAudience,
  cardStatsForConditionScaleAudience,
} from "../../lib/condition-scale";
import {
  isCsvExportTemplatesEnabledFor,
  loadCsvExportTemplateForFormat,
} from "../../lib/csv-export-templates";
import { FULL_CARD_LIST_QUEUE_FULL_MESSAGE } from "../../lib/constants/org-request-queues";
import { cardExportQueue, cardIdListQueue } from "../../lib/org-request-queue";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { revalidateWithEtag } from "../../middleware/etag";
import { storageShareLinkRoute } from "./share-link";
import { parseCardsQuery, parseScanIds } from "../collections/cards-query";
import { loadOrgPricing } from "../../lib/price-source";
import { TCGPLAYER_EXPORT_FORMAT } from "../../lib/constants/tcgplayer-export";
import { exportFormatListsPrices, loadExportListingPrices } from "../../lib/export-listing-prices";
import { loadMarketplaceExportListing, recordMarketplaceExportListing } from "../../lib/marketplace-export";
import {
  findLocationId,
  loadLocationCardStats,
  loadLocationCardSortScope,
  loadLocationFieldDefinitions,
  loadStoredCardIdsPage,
  loadStoredCardReferences,
  loadStoredCardNavigation,
  loadStoredCardsByRowIds,
  loadStoragePickList,
  loadStorageVerifyCards,
  removeCardsFromLocations,
  selectLocatedCards,
  toLocatedCards,
  exportableStorageCard,
  loadStorageLocationExportCards,
  loadStorageLocationExportSummary,
  loadLocations,
  loadStorageLocationsSummary,
  locationNameTaken,
  orderedLocationGuids,
  parseLocationName,
  parseBulkLocationGuids,
  parseStorageLocationSizes,
  selectStoredCards,
  storedCardPosition,
  storedCardsWhere,
  toStoredCards,
  visibleAcquisitionCost,
} from "./shared";
import { orgHasFeature } from "../../lib/plan-config";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { STORAGE_LOCKED_RESULT } from "../../lib/constants/plan-access";
import {
  STORAGE_LOCATION_LIST_CACHE_MAX_ENTRIES,
  STORAGE_LOCATION_LIST_CACHE_TTL_MS,
  STORAGE_LOCATION_NOT_FOUND_MESSAGE,
} from "../../lib/constants/storage-locations";
import {
  STORAGE_LOCATION_CARDS_SUMMARY_CACHE_MAX_ENTRIES,
  STORAGE_LOCATION_CARDS_SUMMARY_CACHE_TTL_MS,
} from "../../lib/constants/storage-location-summaries";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { reclaimOrgFillLocations } from "../../lib/storage-fill-claims";
import {
  assertPrivateCardsFitLocation,
  countPrivateCollectionCards,
} from "../../lib/private-inventory";
import { LOCATION_HOLDS_PRIVATE_CARDS_MESSAGE } from "../../lib/constants/private-inventory";

const storageLocationListCache = createOrgReadCache<StorageLocation[]>(
  "org.storageLocationList",
  STORAGE_LOCATION_LIST_CACHE_TTL_MS,
  STORAGE_LOCATION_LIST_CACHE_MAX_ENTRIES,
);

const storageLocationPageCache = createOrgReadCache<StorageLocationPage>(
  "org.storageLocationPage",
  STORAGE_LOCATION_LIST_CACHE_TTL_MS,
  STORAGE_LOCATION_LIST_CACHE_MAX_ENTRIES,
);

const storageLocationCardsSummaryCache = createOrgReadCache<StorageLocationCardsSummary | null>(
  "org.storageLocationCardsSummary",
  STORAGE_LOCATION_CARDS_SUMMARY_CACHE_TTL_MS,
  STORAGE_LOCATION_CARDS_SUMMARY_CACHE_MAX_ENTRIES,
);

function parseStoredCardsQuery(params: Record<string, string | undefined>) {
  return {
    ...parseCardsQuery(params),
    grouped: false,
    unreviewed: params.unreviewedOnly === "true",
  };
}

const router = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, revalidateWithEtag, async (c) => {
    const orgId = c.get("orgId");
    const jwtClaims = c.get("jwtClaims");
    const data = await storageLocationListCache.get(orgId, "all", () =>
      authQuery(jwtClaims, (tx) => loadLocations(tx, orgId)),
    );
    return c.json({ success: true, data });
  })
  .get("/page", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const jwtClaims = c.get("jwtClaims");
    const params = parsePageParams(c);
    const sort = parseStorageLocationSort(c.req.query(STORAGE_LOCATION_SORT_PARAM));
    const includesSummary = c.req.query(STORAGE_LOCATION_SUMMARY_PARAM) === "true";
    const pageVariantKey = JSON.stringify([
      params.page,
      params.pageSize,
      params.selected,
      sort,
      includesSummary,
    ]);
    const data = await storageLocationPageCache.get(orgId, pageVariantKey, () =>
      authQuery(jwtClaims, async (tx): Promise<StorageLocationPage> => {
        const window = resolvePageWindow(
          params,
          await orderedLocationGuids(tx, orgId, sort),
        );
        const items = await loadLocations(tx, orgId, window.guids);
        const itemsByGuid = new Map(items.map((item) => [item.guid, item]));
        const page = {
          items: window.guids.flatMap((guid) => itemsByGuid.get(guid) ?? []),
          total: window.total,
          page: window.page,
          pageSize: window.pageSize,
        };
        return includesSummary
          ? { ...page, summary: await loadStorageLocationsSummary(tx, orgId) }
          : page;
      }),
    );
    return c.json({ success: true, data });
  })
  .get("/search", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const query = (c.req.query("q") ?? "")
      .trim()
      .slice(0, STORAGE_SEARCH_QUERY_MAX_LENGTH)
      .toLowerCase();
    if (!query) return c.json({ success: true, data: [] });
    const data = await authQuery(c.get("jwtClaims"), async (tx) =>
      toLocatedCards(
        await selectLocatedCards(tx)
          .where(
            and(
              eq(storageLocations.orgId, orgId),
              eq(collections.isDeleted, false),
              sql`lower(${collectionCards.cardName}) LIKE ${containsLikePattern(query)}`,
            ),
          )
          .orderBy(
            asc(collectionCards.cardName),
            asc(storageLocations.name),
            asc(collectionCards.locationPosition),
          )
          .limit(STORAGE_SEARCH_RESULT_LIMIT),
        await canViewCardCosts(tx, orgId, c.get("orgRole"), c.get("userId")),
      ),
    );
    return c.json({ success: true, data });
  })
  .post("/pick-list", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const orgId = c.get("orgId");
    const input = storagePickListRequestSchema.safeParse(
      await c.req.json().catch(() => ({})),
    );
    if (!input.success) {
      return c.json({ success: false, message: "Invalid pick list." }, 400);
    }
    const entries = normalizePickListEntries(input.data.entries);
    const data = await authQuery(c.get("jwtClaims"), async (tx) =>
      loadStoragePickList(
        tx,
        orgId,
        entries,
        await canViewCardCosts(tx, orgId, c.get("orgRole"), c.get("userId")),
      ),
    );
    return c.json({ success: true, data });
  })
  .post("/remove-cards", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req
      .json<{ scanIds?: unknown; canRunInBackground?: boolean }>()
      .catch((): { scanIds?: unknown; canRunInBackground?: boolean } => ({}));
    const scanIds = parseScanIds(body);
    if (!scanIds) {
      return c.json({ success: false, message: "Invalid cards." }, 400);
    }
    const inBackground =
      isLargeBulkAction(scanIds.length) && (await runsQueuedOperations(c, body.canRunInBackground));
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx, audit) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      if (inBackground) {
        const queued: StorageRemoveCardsResult = {
          removed: 0,
          queuedJob: await jobs.queue(tx, c, {
            subjectGuid: randomUUID(),
            subjectName: "",
            plan: { kind: "cardsFromLocation", items: scanIds },
          }),
        };
        return { success: true, data: queued };
      }
      const data: StorageRemoveCardsResult = {
        removed: await removeCardsFromLocations(tx, audit, orgId, scanIds),
      };
      return { success: true, data };
    });
    jobs.startAfterCommit();
    return c.json(result);
  })
  .get("/:guid", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    if (!UUID_PATTERN.test(guid)) {
      return c.json({ success: false, message: "Invalid location." }, 400);
    }
    const [data] = await authQuery(c.get("jwtClaims"), (tx) =>
      loadLocations(tx, orgId, [guid]),
    );
    if (!data) {
      return c.json({ success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE });
    }
    return c.json({ success: true, data });
  })
  .post("/bulk-update", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req
      .json<Record<string, unknown>>()
      .catch((): Record<string, unknown> => ({}));
    const locationGuids = parseBulkLocationGuids(body.locationGuids);
    const sizes = parseStorageLocationSizes(body);
    if (
      !locationGuids ||
      !sizes ||
      (sizes.capacity === undefined && sizes.batchSize === undefined)
    ) {
      return c.json({ success: false, message: "Invalid update." }, 400);
    }
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      const updated = await tx
        .update(storageLocations)
        .set({
          ...(sizes.capacity !== undefined ? { capacity: sizes.capacity } : {}),
          ...(sizes.batchSize !== undefined ? { batchSize: sizes.batchSize } : {}),
          updatedAt: new Date(),
        })
        .where(
          and(
            inArray(storageLocations.guid, locationGuids),
            eq(storageLocations.orgId, orgId),
            eq(storageLocations.isDeleted, false),
          ),
        )
        .returning({ id: storageLocations.id });
      if (sizes.capacity !== undefined) await reclaimOrgFillLocations(tx, orgId);
      const data: StorageLocationBulkResult = { updated: updated.length };
      return { success: true, data };
    });
    return c.json(result);
  })
  .post("/bulk-delete", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req
      .json<Record<string, unknown>>()
      .catch((): Record<string, unknown> => ({}));
    const locationGuids = parseBulkLocationGuids(body.locationGuids);
    if (!locationGuids) {
      return c.json({ success: false, message: "Invalid locations." }, 400);
    }
    const result = await auditedQuery(c, async (tx, audit) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      const deleted = await tx
        .update(storageLocations)
        .set({ isDeleted: true })
        .where(
          and(
            inArray(storageLocations.guid, locationGuids),
            eq(storageLocations.orgId, orgId),
            eq(storageLocations.isDeleted, false),
          ),
        )
        .returning({ guid: storageLocations.guid, labelShortCode: storageLocations.labelShortCode });
      await releaseDeletedStorageLocationLinks(tx, audit, orgId, deleted);
      await reclaimOrgFillLocations(tx, orgId);
      const data: StorageLocationBulkResult = { updated: deleted.length };
      return { success: true, data };
    });
    forgetDeletedStorageLocationLinks(locationGuids);
    return c.json(result);
  })
  .post("/label-links", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req
      .json<Record<string, unknown>>()
      .catch((): Record<string, unknown> => ({}));
    const locationGuids = parseBulkLocationGuids(body.locationGuids);
    if (!locationGuids) {
      return c.json({ success: false, message: "Invalid locations." }, 400);
    }
    const result = await auditedQuery(c, async (tx) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      const data: StorageLabelLink[] = await ensureStorageLabelLinks(tx, orgId, locationGuids);
      return { success: true, data };
    });
    return c.json(result);
  })
  .post("/series", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req
      .json<Record<string, unknown>>()
      .catch((): Record<string, unknown> => ({}));
    const prefix = typeof body.prefix === "string" ? body.prefix.trim() : "";
    const { firstNumber, count } = body;
    const sizes = parseStorageLocationSizes(body);
    if (
      !prefix ||
      !sizes ||
      typeof firstNumber !== "number" ||
      !Number.isInteger(firstNumber) ||
      firstNumber < 0 ||
      firstNumber > STORAGE_LOCATION_SERIES_START_MAX ||
      typeof count !== "number" ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > STORAGE_LOCATION_SERIES_COUNT_MAX
    ) {
      return c.json({ success: false, message: "Invalid series." }, 400);
    }
    const names = storageLocationSeriesNames(prefix, firstNumber, count);
    if (names.some((name) => name.length > STORAGE_LOCATION_NAME_MAX_LENGTH)) {
      return c.json({ success: false, message: "Invalid name." }, 400);
    }
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      const taken = await tx
        .select({ name: storageLocations.name })
        .from(storageLocations)
        .where(
          and(
            eq(storageLocations.orgId, orgId),
            eq(storageLocations.isDeleted, false),
            inArray(
              sql`lower(${storageLocations.name})`,
              names.map((name) => name.toLowerCase()),
            ),
          ),
        );
      const takenNames = new Set(taken.map((row) => row.name.toLowerCase()));
      const newNames = names.filter((name) => !takenNames.has(name.toLowerCase()));
      const limitReached = await storageLocationLimitReachedResult(tx, orgId, newNames.length);
      if (limitReached) return limitReached;
      const created =
        newNames.length > 0
          ? await tx
              .insert(storageLocations)
              .values(
                newNames.map((name) => ({
                  name,
                  orgId,
                  capacity: sizes.capacity ?? null,
                  batchSize: sizes.batchSize ?? null,
                })),
              )
              .returning({ guid: storageLocations.guid })
          : [];
      const data: StorageLocationSeriesResult = {
        created: await loadLocations(
          tx,
          orgId,
          created.map((row) => row.guid!),
        ),
        skippedNames: names.filter((name) => takenNames.has(name.toLowerCase())),
      };
      return { success: true, data };
    });
    return c.json(result);
  })
  .post("/", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req
      .json<Record<string, unknown>>()
      .catch((): Record<string, unknown> => ({}));
    const name = parseLocationName(body.name);
    const sizes = parseStorageLocationSizes(body);
    if (!name || !sizes) {
      return c.json({ success: false, message: "Invalid name." }, 400);
    }
    const requestsPrivateLocation =
      body.isPrivate === true &&
      isFeatureEnabled("privateInventory", {
        orgId,
        isStaff: await isPlatformStaff(c.get("userId")),
      });
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      if (await locationNameTaken(tx, orgId, name)) {
        return { success: false, message: STORAGE_LOCATION_NAME_TAKEN_MESSAGE };
      }
      const limitReached = await storageLocationLimitReachedResult(tx, orgId, 1);
      if (limitReached) return limitReached;
      const [created] = await tx
        .insert(storageLocations)
        .values({
          name,
          orgId,
          isPrivate: requestsPrivateLocation && (await orgHasFeature(tx, orgId, "businessTools")),
          capacity: sizes.capacity ?? null,
          batchSize: sizes.batchSize ?? null,
        })
        .returning({ guid: storageLocations.guid });
      return {
        success: true,
        data: { guid: created.guid! },
      };
    });
    return c.json(result);
  })
  .put("/:guid", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const body = await c.req
      .json<Record<string, unknown>>()
      .catch((): Record<string, unknown> => ({}));
    const name = parseLocationName(body.name);
    const sizes = parseStorageLocationSizes(body);
    if (!name || !sizes) {
      return c.json({ success: false, message: "Invalid name." }, 400);
    }
    const bodyIsPrivate = typeof body.isPrivate === "boolean" ? body.isPrivate : undefined;
    const requestedIsPrivate =
      bodyIsPrivate !== undefined &&
      isFeatureEnabled("privateInventory", {
        orgId,
        isStaff: await isPlatformStaff(c.get("userId")),
      })
        ? bodyIsPrivate
        : undefined;
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      if (await locationNameTaken(tx, orgId, name, guid)) {
        return { success: false, message: STORAGE_LOCATION_NAME_TAKEN_MESSAGE };
      }
      const appliesIsPrivate =
        requestedIsPrivate !== undefined && (await orgHasFeature(tx, orgId, "businessTools"));
      if (appliesIsPrivate && requestedIsPrivate === false) {
        const privateCardCount = await countPrivateCollectionCards(
          tx,
          sql`cc.location_id = (SELECT id FROM storage_locations WHERE guid = ${guid}::uuid AND org_id = ${orgId})`,
        );
        if (privateCardCount > 0) {
          return {
            success: false,
            message: LOCATION_HOLDS_PRIVATE_CARDS_MESSAGE,
            errorCode: LOCATION_HOLDS_PRIVATE_CARDS_ERROR_CODE,
          };
        }
      }
      const updated = await tx
        .update(storageLocations)
        .set({
          name,
          ...(appliesIsPrivate ? { isPrivate: requestedIsPrivate } : {}),
          ...(sizes.capacity !== undefined ? { capacity: sizes.capacity } : {}),
          ...(sizes.batchSize !== undefined ? { batchSize: sizes.batchSize } : {}),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(storageLocations.guid, guid),
            eq(storageLocations.orgId, orgId),
            eq(storageLocations.isDeleted, false),
          ),
        )
        .returning({ id: storageLocations.id });
      if (updated.length === 0) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      if (sizes.capacity !== undefined) await reclaimOrgFillLocations(tx, orgId);
      return { success: true, data: null };
    });
    return c.json(result);
  })
  .delete("/:guid", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await auditedQuery(c, async (tx, audit) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      const location = await tx.query.storageLocations.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
        columns: { id: true, guid: true, labelShortCode: true },
      });
      if (!location) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      await tx
        .update(storageLocations)
        .set({ isDeleted: true })
        .where(eq(storageLocations.id, location.id));
      await releaseDeletedStorageLocationLinks(tx, audit, orgId, [location]);
      await reclaimOrgFillLocations(tx, orgId);
      return { success: true, data: null };
    });
    forgetDeletedStorageLocationLinks([guid]);
    return c.json(result);
  })
  .get("/:guid/cards", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const locationId = await findLocationId(tx, orgId, guid);
      if (locationId === null) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const rows = await selectStoredCards(tx)
        .where(storedCardsWhere(locationId))
        .orderBy(asc(storedCardPosition), asc(collectionCards.id));
      const data: StorageLocationCard[] = await toStoredCards(
        rows,
        await canViewCardCosts(tx, orgId, c.get("orgRole"), c.get("userId")),
      );
      return { success: true, data };
    });
    return c.json(result);
  })
  .get("/:guid/cards/page", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const pageSize = Math.min(
      Math.max(
        Number.parseInt(c.req.query("limit") ?? "", 10) ||
          STORAGE_CARDS_PAGE_SIZE,
        1,
      ),
      STORAGE_CARDS_PAGE_SIZE_MAX,
    );
    const requestedPage = Math.max(
      Number.parseInt(c.req.query("page") ?? "", 10) || 1,
      1,
    );
    const query = parseStoredCardsQuery(await cardQueryParamsForConditionScaleAudience(c));
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const locationId = await findLocationId(tx, orgId, guid);
      if (locationId === null) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const { rowIds, total, page } = await loadStoredCardIdsPage(
        tx,
        locationId,
        query,
        await loadLocationCardSortScope(tx, orgId, locationId, query),
        pageSize,
        requestedPage,
      );
      const data: StorageLocationCardPage = {
        cards: await toStoredCards(
          await loadStoredCardsByRowIds(tx, rowIds),
          await canViewCardCosts(tx, orgId, c.get("orgRole"), c.get("userId")),
        ),
        total,
        page,
        pageSize,
      };
      return { success: true, data };
    });
    return c.json(result);
  })
  .get("/:guid/cards/ids", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const query = parseStoredCardsQuery(await cardQueryParamsForConditionScaleAudience(c));
    const queuedLoad = cardIdListQueue.tryRun(orgId, () => authQuery(c.get("jwtClaims"), async (tx) => {
      const locationId = await findLocationId(tx, orgId, guid);
      if (locationId === null) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const data: StorageLocationCardReference[] =
        await loadStoredCardReferences(
          tx,
          locationId,
          query,
          await loadLocationCardSortScope(tx, orgId, locationId, query),
        );
      return { success: true, data };
    }));
    if (!queuedLoad) {
      return c.json({ success: false, message: FULL_CARD_LIST_QUEUE_FULL_MESSAGE }, 429);
    }
    return c.json(await queuedLoad);
  })
  .get("/:guid/cards/next-unreviewed", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const locationId = await findLocationId(tx, orgId, guid);
      if (locationId === null) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const [row] = await tx
        .select({ scanId: collectionCards.guid })
        .from(collectionCards)
        .innerJoin(
          collections,
          eq(collections.id, collectionCards.collectionId),
        )
        .where(
          storedCardsWhere(locationId, eq(collectionCards.isReviewed, false)),
        )
        .orderBy(asc(storedCardPosition), asc(collectionCards.id))
        .limit(1);
      return { success: true, data: row?.scanId ?? null };
    });
    return c.json(result);
  })
  .get("/:guid/cards/:scanId/context", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const scanId = c.req.param("scanId");
    const query = parseStoredCardsQuery(await cardQueryParamsForConditionScaleAudience(c));
    if (!UUID_PATTERN.test(scanId)) {
      return c.json({ success: false, message: "Invalid card id." }, 400);
    }
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const locationId = await findLocationId(tx, orgId, guid);
      if (locationId === null) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const [current] = await selectStoredCards(tx)
        .where(storedCardsWhere(locationId, eq(collectionCards.guid, scanId)))
        .limit(1);
      if (!current) return { success: true, data: null };
      const navigation = await loadStoredCardNavigation(
        tx,
        locationId,
        query,
        await loadLocationCardSortScope(tx, orgId, locationId, query),
        scanId,
        query.unreviewed === true,
      );
      if (!navigation) return { success: true, data: null };
      const data: StorageLocationCardContext = {
        card: (
          await toStoredCards(
            [current],
            await canViewCardCosts(tx, orgId, c.get("orgRole"), c.get("userId")),
          )
        )[0],
        ...navigation,
      };
      return { success: true, data };
    });
    return c.json(result);
  })
  .get("/:guid/cards/verify", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const locationId = await findLocationId(tx, orgId, guid);
      if (locationId === null) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const data: StorageLocationSearchResult[] = await loadStorageVerifyCards(
        tx,
        locationId,
        await canViewCardCosts(tx, orgId, c.get("orgRole"), c.get("userId")),
      );
      return { success: true, data };
    });
    return c.json(result);
  })
  .get("/:guid/cards/summary", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const data = await storageLocationCardsSummaryCache.get(orgId, guid, () =>
      authQuery(c.get("jwtClaims"), async (tx): Promise<StorageLocationCardsSummary | null> => {
        const locationId = await findLocationId(tx, orgId, guid);
        if (locationId === null) return null;
        const fieldDefinitions = await loadLocationFieldDefinitions(tx, locationId);
        return {
          stats: await loadLocationCardStats(
            tx,
            locationId,
            await loadOrgPricing(tx, orgId),
          ),
          sortableFields: fieldDefinitions.filter((field) => SORTABLE_FIELD_TYPES.includes(field.type)),
          filterableFields: cardFilterableFields(fieldDefinitions),
        };
      }),
    );
    if (!data) {
      return c.json({ success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE });
    }
    const isStaff = await isPlatformStaff(c.get("userId"));
    const showsAdvancedFilters = isFeatureEnabled("advancedCardFilters", { orgId, isStaff });
    const summaryForAudience = {
      ...data,
      stats: cardStatsForConditionScaleAudience(data.stats, acceptsCardmarketConditions({ orgId, isStaff })),
    };
    const { filterableFields, ...summary } = summaryForAudience;
    return c.json({ success: true, data: showsAdvancedFilters ? summaryForAudience : summary });
  })
  .get("/:guid/cards/export", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const locationId = await findLocationId(tx, orgId, guid);
      if (locationId === null) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      return {
        success: true,
        data: await loadStorageLocationExportCards(tx, locationId),
      };
    });
    return c.json(result);
  })
  .get("/:guid/cards/export-summary", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const locationId = await findLocationId(tx, orgId, guid);
      if (locationId === null) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      return {
        success: true,
        data: await loadStorageLocationExportSummary(tx, locationId),
      };
    });
    return c.json(result);
  })
  .post("/:guid/cards/csv-export", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const input = storageLocationCsvExportRequestSchema.safeParse(
      await c.req.json().catch(() => ({})),
    );
    if (!input.success) {
      return c.json({ success: false, message: "Invalid export request." }, 400);
    }
    const isCustomFormat = customExportTemplateGuid(input.data.format) !== null;
    const isStaff =
      (!!input.data.listedOn ||
        input.data.format === TCGPLAYER_EXPORT_FORMAT ||
        isCustomFormat ||
        exportFormatListsPrices(input.data.format)) &&
      (await isPlatformStaff(c.get("userId")));
    const loadsCustomTemplate = isCustomFormat && isCsvExportTemplatesEnabledFor(orgId, isStaff);
    const queuedLoad = cardExportQueue.tryRun(orgId, () => authQuery(c.get("jwtClaims"), async (tx) => {
      const location = await tx.query.storageLocations.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
        columns: { id: true, name: true, batchSize: true },
      });
      if (!location) return null;
      const customTemplate = loadsCustomTemplate
        ? await loadCsvExportTemplateForFormat(tx, orgId, input.data.format)
        : null;
      const locationCards = await loadStorageLocationExportCards(tx, location.id);
      const selectedScanIds = input.data.scanIds
        ? new Set(input.data.scanIds)
        : null;
      const cards = selectedScanIds
        ? locationCards.filter((card) => selectedScanIds.has(card.scanId))
        : locationCards;
      const gameKeys = [...new Set(cards.map((card) => card.gameKey))];
      const singleGameKey = gameKeys.length === 1 ? gameKeys[0] : null;
      const game = singleGameKey
        ? await tx.query.games.findFirst({
            where: (t, { eq }) => eq(t.key, singleGameKey),
            columns: { key: true, name: true, fieldDefinitions: true },
          })
        : undefined;
      const pricing = await loadOrgPricing(tx, orgId);
      const exportCards = cards.map((card) => ({ ...exportableStorageCard(card), scanId: card.scanId }));
      const listingInput = { orgId, isStaff, format: input.data.format, listedOn: input.data.listedOn, cards: exportCards, pricing };
      const listingPricesByEntryKey = await loadExportListingPrices(tx, listingInput);
      const marketplaceListing = await loadMarketplaceExportListing(tx, listingInput, listingPricesByEntryKey);
      return { location, customTemplate, cards, gameKeys, game, pricing, marketplaceListing, listingPricesByEntryKey };
    }));
    if (!queuedLoad) {
      return c.json({ success: false, message: FULL_CARD_LIST_QUEUE_FULL_MESSAGE }, 429);
    }
    const loaded = await queuedLoad;
    if (!loaded) {
      return c.json({ success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE }, 404);
    }
    const { location, customTemplate, cards, gameKeys, game, pricing, marketplaceListing, listingPricesByEntryKey } = loaded;
    const result = await buildCardExport({
      writesCardmarketConditions: acceptsCardmarketConditions({ orgId, isStaff }),
      format: input.data.format,
      customTemplate,
      combineDuplicates: input.data.combineDuplicates,
      includesUnmatchedCards: input.data.includesUnmatchedCards,
      cards: cards.map((card) => ({
        ...exportableStorageCard(card),
        storageLocation: {
          guid,
          name: location.name,
          position: card.position,
          batchSize: location.batchSize,
        },
      })),
      gameKeys,
      game: game
        ? {
            key: game.key,
            name: game.name,
            fieldDefinitions: (game.fieldDefinitions as FieldMeta[] | null) ?? [],
          }
        : null,
      exportName: location.name,
      pricing,
      listingPricesByEntryKey,
    });
    if (!result.success) return c.json(result, 400);
    if (marketplaceListing) await recordMarketplaceExportListing(c, marketplaceListing);
    return cardExportResponse(c, result);
  })
  .post("/:guid/cards/mark-downloaded", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const scanIds = parseScanIds(await c.req.json().catch(() => ({})));
    if (!UUID_PATTERN.test(guid) || !scanIds) {
      return c.json({ success: false, message: "Invalid card ids." }, 400);
    }
    const markedByCollection = await authQuery(
      c.get("jwtClaims"),
      async (tx) => {
        const locationId = await findLocationId(tx, orgId, guid);
        if (locationId === null) return null;
        const marked = await tx
          .update(collectionCards)
          .set({ isDownloaded: true })
          .where(
            and(
              sql`${collectionCards.guid} = ANY(${uuidArraySql(scanIds)})`,
              eq(collectionCards.orgId, orgId),
              eq(collectionCards.locationId, locationId),
            ),
          )
          .returning({
            scanId: collectionCards.guid,
            collectionId: collectionCards.collectionId,
          });
        const collectionIds = [
          ...new Set(marked.map((row) => row.collectionId)),
        ];
        const collectionRows = collectionIds.length
          ? await tx
              .select({ id: collections.id, guid: collections.guid })
              .from(collections)
              .where(inArray(collections.id, collectionIds))
          : [];
        return collectionRows.map((collection) => ({
          collectionGuid: collection.guid!,
          scanIds: marked
            .filter((row) => row.collectionId === collection.id)
            .map((row) => row.scanId!),
        }));
      },
    );
    if (!markedByCollection) {
      return c.json({ success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE });
    }
    for (const { collectionGuid, scanIds: markedIds } of markedByCollection) {
      emitToSession(orgId, collectionGuid, "cards_downloaded", { scanIds: markedIds });
    }
    return c.json({ success: true, data: null });
  })
  .post("/:guid/cards/from-collection", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const body = await c.req
      .json<{ collectionGuid?: unknown }>()
      .catch(() => ({ collectionGuid: undefined }));
    const collectionGuid = body.collectionGuid;
    if (
      !UUID_PATTERN.test(guid) ||
      typeof collectionGuid !== "string" ||
      !UUID_PATTERN.test(collectionGuid)
    ) {
      return c.json({ success: false, message: "Invalid request." }, 400);
    }
    const movesInBackground = await runsLargeBulkActionsInBackground(c);
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx, audit) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      const location = await tx.query.storageLocations.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
        columns: { id: true, name: true },
      });
      if (!location) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const locationId = location.id;
      const collection = await tx.query.collections.findFirst({
        where: (t, { eq, and }) =>
          and(
            eq(t.guid, collectionGuid),
            eq(t.orgId, orgId),
            eq(t.isDeleted, false),
          ),
        columns: { id: true, name: true },
      });
      if (!collection) {
        return { success: false, message: "Collection not found." };
      }
      if (movesInBackground) {
        const unplaced = await tx
          .select({ id: collectionCards.id })
          .from(collectionCards)
          .where(
            and(
              eq(collectionCards.collectionId, collection.id),
              isNull(collectionCards.locationId),
            ),
          )
          .orderBy(collectionCards.scannedAt, collectionCards.id);
        if (isLargeBulkAction(unplaced.length)) {
          await assertPrivateCardsFitLocation(
            tx,
            locationId,
            sql`cc.collection_id = ${collection.id} AND cc.location_id IS NULL`,
          );
          const queuedJob = await jobs.queue(tx, c, {
            subjectGuid: guid,
            subjectName: location.name,
            targetGuid: collectionGuid,
            targetName: collection.name,
            plan: {
              kind: "collectionToLocation",
              collectionId: collection.id,
              locationId,
              locationGuid: guid,
              items: unplaced.map((card) => card.id),
            },
          });
          const data: MoveCardsToCollectionResult & BulkJobQueued = { moved: unplaced.length, queuedJob };
          return { success: true, data };
        }
      }
      const movedScanIds = await moveCollectionToLocation(tx, audit, {
        collectionId: collection.id,
        locationId,
      });
      await tx
        .update(storageLocations)
        .set({ lastUsedAt: new Date() })
        .where(eq(storageLocations.id, locationId));
      await recordCardsStoredWebhookEvents(tx, orgId, guid, movedScanIds);
      return {
        success: true,
        data: { moved: movedScanIds.length },
      };
    });
    jobs.startAfterCommit();
    return c.json(result);
  })
  .post("/:guid/cards", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const body = await c.req
      .json<{ scanIds?: unknown }>()
      .catch(() => ({ scanIds: undefined }));
    const scanIds = Array.isArray(body.scanIds)
      ? body.scanIds.filter(
          (id): id is string => typeof id === "string" && UUID_PATTERN.test(id),
        )
      : [];
    const inBackground =
      isLargeBulkAction(scanIds.length) && (await runsLargeBulkActionsInBackground(c));
    if (
      !UUID_PATTERN.test(guid) ||
      scanIds.length === 0 ||
      scanIds.length > (inBackground ? BULK_SCAN_IDS_MAX : STORAGE_MOVE_CARDS_MAX)
    ) {
      return c.json({ success: false, message: "Invalid cards." }, 400);
    }
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx, audit) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      const location = await tx.query.storageLocations.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
        columns: { id: true, name: true },
      });
      if (!location) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      if (inBackground) {
        const cards = await tx
          .select({ id: collectionCards.id, collectionGuid: collections.guid, collectionName: collections.name })
          .from(collectionCards)
          .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
          .where(
            and(
              eq(collectionCards.orgId, orgId),
              eq(collections.isDeleted, false),
              sql`${collectionCards.guid} = ANY(${uuidArraySql(scanIds)})`,
              sql`${collectionCards.locationId} IS DISTINCT FROM ${location.id}`,
            ),
          )
          .orderBy(collectionCards.scannedAt, collectionCards.id);
        await assertPrivateCardsFitLocation(
          tx,
          location.id,
          sql`cc.org_id = ${orgId} AND cc.guid = ANY(${uuidArraySql(scanIds)})`,
        );
        const sourceCollections = new Set(cards.map((card) => card.collectionGuid));
        const onlySource = sourceCollections.size === 1 ? cards[0] : null;
        const queuedJob = await jobs.queue(tx, c, {
          subjectGuid: guid,
          subjectName: location.name,
          targetGuid: onlySource?.collectionGuid ?? null,
          targetName: onlySource?.collectionName ?? null,
          plan: {
            kind: "cardsToLocation",
            locationId: location.id,
            locationGuid: guid,
            items: cards.map((card) => card.id),
          },
        });
        const data: MoveCardsToCollectionResult & BulkJobQueued = { moved: cards.length, queuedJob };
        return { success: true, data };
      }
      const movedScanIds = await moveCardsToLocation(tx, audit, {
        orgId,
        locationId: location.id,
        scanIds,
      });
      await tx
        .update(storageLocations)
        .set({ lastUsedAt: new Date() })
        .where(eq(storageLocations.id, location.id));
      await recordCardsStoredWebhookEvents(tx, orgId, guid, movedScanIds);
      return {
        success: true,
        data: { moved: movedScanIds.length },
      };
    });
    jobs.startAfterCommit();
    return c.json(result);
  })
  .delete("/:guid/cards/:scanId", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const scanId = c.req.param("scanId");
    const result = await auditedQuery(c, async (tx, audit) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      const location = await tx.query.storageLocations.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
        columns: { id: true },
      });
      if (!location) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const removedCardWhere = and(
        eq(collectionCards.guid, scanId),
        eq(collectionCards.orgId, orgId),
        eq(collectionCards.locationId, location.id),
      )!;
      const updated = await withCardAudit(tx, audit, { where: removedCardWhere }, () =>
        tx
          .update(collectionCards)
          .set({
            locationId: null,
            locationPosition: null,
            binEmptiedAt: sql`coalesce(${collectionCards.binEmptiedAt}, now())`,
          })
          .where(removedCardWhere)
          .returning({ id: collectionCards.id }),
      );
      if (updated.length === 0) {
        return {
          success: false,
          message: "Card not found in this location.",
        };
      }
      return { success: true, data: null };
    });
    return c.json(result);
  })
  .route("/", storageShareLinkRoute);

export { router as storageLocationsRouter };
