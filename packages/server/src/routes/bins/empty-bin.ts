import type { EmptyBinOptions } from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { storageLocations } from "../../db/schema";
import { markBinsEmptied } from "../../lib/bin-emptying";
import {
  findEmptiedBinCardsToMove,
  isBinEmptyIntoCollectionEnabledFor,
  moveEmptiedBinCards,
  resolveEmptyIntoCollectionId,
  targetCollectionIdsOfBin,
} from "../../lib/bin-empty-into-collection";
import {
  INVALID_EMPTY_INTO_COLLECTION,
  INVALID_EMPTY_INTO_COLLECTION_MESSAGE,
} from "../../lib/constants/bin-empty-into-collection";
import { assignBinToLocation } from "../../lib/storage-locations";
import { reclaimFillLocations } from "../../lib/storage-fill-claims";
import { emitCardsStoredWebhook } from "../../lib/webhooks/events";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { resolveGameId, activeBinSetWhere, loadBinConfigs } from "./shared";
import { orgHasFeature } from "../../lib/plan-config";
import { STORAGE_UPGRADE_MESSAGE } from "../../lib/constants/plan-access";
import { STORAGE_LOCATION_NOT_FOUND_MESSAGE } from "../../lib/constants/storage-locations";

export const emptyBinRoute = new Hono<AppEnv>().post(
  "/bins/:binNumber/empty",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const binNumber = parseInt(c.req.param("binNumber"));
    if (!Number.isInteger(binNumber) || binNumber < 1) {
      return c.json({ success: false, message: "Invalid bin number." }, 400);
    }
    const gameGuid = c.req.query("gameGuid");
    const {
      locationGuid: requestedLocationGuid,
      collectionGuid,
      storeInClaimedLocation = false,
      moveToCollectionGuid,
    } =
      await c.req.json<EmptyBinOptions>().catch((): EmptyBinOptions => ({}));
    if ((requestedLocationGuid || storeInClaimedLocation) && !collectionGuid) {
      return c.json(
        { success: false, message: "A collection is required." },
        400,
      );
    }
    const movesIntoCollections = await isBinEmptyIntoCollectionEnabledFor(c);
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = await resolveGameId(tx, gameGuid);
      const activeBinSet = await tx.query.binSets.findFirst({
        where: (t) => activeBinSetWhere(t, orgId, gameId),
        columns: { id: true, gameId: true },
      });
      if (!activeBinSet)
        return { message: "No active set found.", success: false };

      const requestedTargetCollectionId =
        movesIntoCollections && typeof moveToCollectionGuid === "string"
          ? await resolveEmptyIntoCollectionId(
              tx,
              orgId,
              activeBinSet.gameId,
              moveToCollectionGuid,
            )
          : null;
      if (requestedTargetCollectionId === INVALID_EMPTY_INTO_COLLECTION)
        return { message: INVALID_EMPTY_INTO_COLLECTION_MESSAGE, success: false };

      const collection = collectionGuid
        ? await tx.query.collections.findFirst({
            where: (t, { eq, and }) =>
              and(
                eq(t.guid, collectionGuid),
                eq(t.orgId, orgId),
                eq(t.isDeleted, false),
              ),
            columns: { id: true },
          })
        : undefined;
      if (collectionGuid && !collection) {
        return { message: "Collection not found.", success: false };
      }

      let locationGuid = requestedLocationGuid;
      if (!locationGuid && storeInClaimedLocation) {
        await reclaimFillLocations(tx, activeBinSet.id);
        const bin = await tx.query.bins.findFirst({
          where: (t, { eq, and }) =>
            and(
              eq(t.binSet, activeBinSet.id),
              eq(t.binNumber, binNumber),
              eq(t.isDeleted, false),
              eq(t.isCatchAll, false),
            ),
          columns: { claimedStorageLocationId: true },
          with: { claimedStorageLocation: { columns: { guid: true } } },
        });
        locationGuid = bin?.claimedStorageLocation?.guid ?? undefined;
      }

      const storesInLocation = !!locationGuid && !!collection;
      if (storesInLocation && !(await orgHasFeature(tx, orgId, "storage"))) {
        return {
          message: STORAGE_UPGRADE_MESSAGE,
          success: false,
          upgradeRequired: true,
        };
      }
      const location = storesInLocation
        ? await tx.query.storageLocations.findFirst({
            where: (t, { eq, and }) =>
              and(
                eq(t.guid, locationGuid!),
                eq(t.orgId, orgId),
                eq(t.isDeleted, false),
              ),
            columns: { id: true },
          })
        : undefined;
      if (storesInLocation && !location) {
        return { message: STORAGE_LOCATION_NOT_FOUND_MESSAGE, success: false };
      }

      const collectionMoves = movesIntoCollections
        ? await findEmptiedBinCardsToMove(tx, {
            orgId,
            binSetId: activeBinSet.id,
            binNumbers: [binNumber],
            sourceCollectionId: collection?.id,
            targetCollectionId: requestedTargetCollectionId,
          })
        : [];
      const movedToCollectionCount = await moveEmptiedBinCards(
        tx,
        audit,
        orgId,
        collectionMoves,
      );
      const movedIntoCollectionIds = targetCollectionIdsOfBin(collectionMoves, binNumber);

      let storedScanIds: string[] = [];
      if (location && collection) {
        storedScanIds = await assignBinToLocation(tx, audit, {
          binNumber,
          collectionId: collection.id,
          locationId: location.id,
        });
        for (const targetCollectionId of movedIntoCollectionIds) {
          storedScanIds.push(
            ...(await assignBinToLocation(tx, audit, {
              binNumber,
              collectionId: targetCollectionId,
              locationId: location.id,
            })),
          );
        }
        await tx
          .update(storageLocations)
          .set({ lastUsedAt: new Date() })
          .where(eq(storageLocations.id, location.id));
      }

      await markBinsEmptied(tx, audit, orgId, [binNumber], collection?.id);
      if (collection) {
        for (const targetCollectionId of movedIntoCollectionIds) {
          await markBinsEmptied(tx, audit, orgId, [binNumber], targetCollectionId);
        }
      }
      await reclaimFillLocations(tx, activeBinSet.id);

      return {
        message: "Bin marked as emptied.",
        success: true,
        assignedCount: storedScanIds.length,
        storedScanIds,
        storedLocationGuid: storedScanIds.length > 0 ? (locationGuid ?? null) : null,
        ...(movedToCollectionCount > 0 ? { movedToCollectionCount } : {}),
        data: await loadBinConfigs(tx, orgId, activeBinSet.id),
      };
    });
    if (
      result.success &&
      "storedScanIds" in result &&
      result.storedScanIds &&
      result.storedLocationGuid
    ) {
      emitCardsStoredWebhook(orgId, result.storedLocationGuid, result.storedScanIds);
    }
    return c.json(result);
  },
);
