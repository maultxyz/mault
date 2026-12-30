import type { EmptyAllBinsInput } from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { storageLocations } from "../../db/schema";
import { markBinsEmptied } from "../../lib/bin-emptying";
import {
  findEmptiedBinCardsToMove,
  isBinEmptyIntoCollectionEnabledFor,
  moveEmptiedBinCards,
  targetCollectionIdsOfBin,
} from "../../lib/bin-empty-into-collection";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { assignBinToLocation } from "../../lib/storage-locations";
import { reclaimFillLocations } from "../../lib/storage-fill-claims";
import { recordCardsStoredWebhookEvents } from "../../lib/webhooks/event-outbox";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  loadSets,
  resetAutoAssignBins,
  resolveGameId,
  shownBinSetQuery,
  snapshotBinSet,
} from "./shared";
import { orgHasFeature } from "../../lib/plan-config";
import { STORAGE_UPGRADE_MESSAGE } from "../../lib/constants/plan-access";
import { STORAGE_LOCATION_NOT_FOUND_MESSAGE } from "../../lib/constants/storage-locations";

export const emptyAllBinsRoute = new Hono<AppEnv>().post(
  "/bins/empty-all",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const gameGuid = c.req.query("gameGuid");
    const {
      binNumbers = [],
      collectionGuid,
      locations: requestedLocations = [],
      resetAutoAssignedRules = false,
      storeInClaimedLocations = false,
    } = await c.req
      .json<Partial<EmptyAllBinsInput>>()
      .catch((): Partial<EmptyAllBinsInput> => ({}));
    if (
      !Array.isArray(binNumbers) ||
      binNumbers.some((n) => !Number.isInteger(n) || n < 1)
    ) {
      return c.json({ success: false, message: "Invalid bin numbers." }, 400);
    }
    if (
      !Array.isArray(requestedLocations) ||
      requestedLocations.some(
        (l) =>
          !Number.isInteger(l?.binNumber) ||
          typeof l?.locationGuid !== "string" ||
          !UUID_PATTERN.test(l.locationGuid),
      )
    ) {
      return c.json({ success: false, message: "Invalid locations." }, 400);
    }
    if (typeof resetAutoAssignedRules !== "boolean") {
      return c.json(
        { success: false, message: "Invalid resetAutoAssignedRules." },
        400,
      );
    }
    if (typeof storeInClaimedLocations !== "boolean") {
      return c.json(
        { success: false, message: "Invalid storeInClaimedLocations." },
        400,
      );
    }
    if (
      (requestedLocations.length > 0 || storeInClaimedLocations) &&
      !collectionGuid
    ) {
      return c.json(
        { success: false, message: "A collection is required." },
        400,
      );
    }
    const movesIntoCollections = await isBinEmptyIntoCollectionEnabledFor(c);
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = await resolveGameId(tx, gameGuid);
      const shownBinSet = await tx.query.binSets.findFirst({
        ...shownBinSetQuery(orgId, gameId),
        columns: { id: true, guid: true, autoAssignField: true },
        with: {
          bins: {
            where: (bin, { eq }) => eq(bin.isDeleted, false),
            columns: { binNumber: true },
          },
        },
      });
      const locations = [...requestedLocations];
      if (storeInClaimedLocations && shownBinSet) {
        await reclaimFillLocations(tx, shownBinSet.id);
        const explicitBins = new Set(locations.map((l) => l.binNumber));
        const claimedBins = await tx.query.bins.findMany({
          where: (t, { eq, and, isNotNull }) =>
            and(
              eq(t.binSet, shownBinSet.id),
              eq(t.isDeleted, false),
              eq(t.isCatchAll, false),
              isNotNull(t.claimedStorageLocationId),
            ),
          columns: { binNumber: true },
          with: { claimedStorageLocation: { columns: { guid: true } } },
        });
        for (const bin of claimedBins) {
          const claimedGuid = bin.claimedStorageLocation?.guid;
          if (claimedGuid && !explicitBins.has(bin.binNumber)) {
            locations.push({ binNumber: bin.binNumber, locationGuid: claimedGuid });
          }
        }
      }
      const emptiedBinNumbers = [
        ...new Set([
          ...(shownBinSet?.bins.map((b) => b.binNumber) ?? []),
          ...binNumbers,
          ...locations.map((l) => l.binNumber),
        ]),
      ];
      if (emptiedBinNumbers.length === 0)
        return { message: "No bins to empty.", success: false };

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

      const storesInLocations = locations.length > 0 && !!collection;
      if (storesInLocations && !(await orgHasFeature(tx, orgId, "storage"))) {
        return {
          message: STORAGE_UPGRADE_MESSAGE,
          success: false,
          upgradeRequired: true,
        };
      }
      const locationIds = new Map<string, number>();
      if (storesInLocations) {
        for (const { locationGuid } of locations) {
          if (locationIds.has(locationGuid)) continue;
          const location = await tx.query.storageLocations.findFirst({
            where: (t, { eq, and }) =>
              and(
                eq(t.guid, locationGuid),
                eq(t.orgId, orgId),
                eq(t.isDeleted, false),
              ),
            columns: { id: true },
          });
          if (!location) {
            return {
              message: STORAGE_LOCATION_NOT_FOUND_MESSAGE,
              success: false,
            };
          }
          locationIds.set(locationGuid, location.id);
        }
      }

      const collectionMoves =
        movesIntoCollections && shownBinSet
          ? await findEmptiedBinCardsToMove(tx, {
              orgId,
              binSetId: shownBinSet.id,
              binNumbers: emptiedBinNumbers,
              sourceCollectionId: collection?.id,
            })
          : [];
      const movedToCollectionCount = await moveEmptiedBinCards(
        tx,
        audit,
        orgId,
        collectionMoves,
      );

      const stored = new Map<string, string[]>();
      if (storesInLocations && collection) {
        for (const { binNumber, locationGuid } of locations) {
          const locationId = locationIds.get(locationGuid)!;
          const scanIds = await assignBinToLocation(tx, audit, {
            binNumber,
            collectionId: collection.id,
            locationId,
          });
          for (const targetCollectionId of targetCollectionIdsOfBin(collectionMoves, binNumber)) {
            scanIds.push(
              ...(await assignBinToLocation(tx, audit, {
                binNumber,
                collectionId: targetCollectionId,
                locationId,
              })),
            );
          }
          stored.set(locationGuid, [
            ...(stored.get(locationGuid) ?? []),
            ...scanIds,
          ]);
        }
        const now = new Date();
        for (const locationId of locationIds.values()) {
          await tx
            .update(storageLocations)
            .set({ lastUsedAt: now })
            .where(eq(storageLocations.id, locationId));
        }
        for (const [locationGuid, scanIds] of stored) {
          await recordCardsStoredWebhookEvents(tx, orgId, locationGuid, scanIds);
        }
      }

      await markBinsEmptied(tx, audit, orgId, emptiedBinNumbers, collection?.id);
      if (collection) {
        for (const targetCollectionId of new Set(collectionMoves.map((move) => move.targetCollectionId))) {
          await markBinsEmptied(
            tx,
            audit,
            orgId,
            collectionMoves
              .filter((move) => move.targetCollectionId === targetCollectionId)
              .map((move) => move.binNumber),
            targetCollectionId,
          );
        }
      }
      if (shownBinSet) await reclaimFillLocations(tx, shownBinSet.id, collection?.id);

      if (resetAutoAssignedRules && shownBinSet?.autoAssignField) {
        await snapshotBinSet(tx, audit, shownBinSet.id, shownBinSet.guid!, orgId);
        await resetAutoAssignBins(tx, shownBinSet.id);
      }

      const sets = await loadSets(tx, orgId);
      return {
        ...sets,
        assignedCount: [...stored.values()].reduce(
          (sum, ids) => sum + ids.length,
          0,
        ),
        ...(movedToCollectionCount > 0 ? { movedToCollectionCount } : {}),
        stored,
      };
    });
    if (result.success && "stored" in result) {
      const { stored: _stored, ...body } = result;
      return c.json(body);
    }
    return c.json(result);
  },
);
