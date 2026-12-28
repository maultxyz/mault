import { PRESET_FILL_STORAGE_LOCATIONS_MAX } from "@magic-vault/shared";
import { and, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { binSets, storageLocations } from "../../db/schema";
import { STORAGE_UPGRADE_MESSAGE } from "../../lib/constants/plan-access";
import { STORAGE_LOCATION_NOT_FOUND_MESSAGE } from "../../lib/constants/storage-locations";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { isValidBinNumber } from "../../lib/bin-set-limits";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { orgHasFeature } from "../../lib/plan-config";
import { assignedBinNumbers, reclaimFillLocations } from "../../lib/storage-fill-claims";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { loadSets } from "./shared";

export const setFillLocationsRoute = new Hono<AppEnv>().put(
  "/:guid/fill-locations",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const { storageLocationGuids, binNumbersByLocationGuid } = await c.req
      .json<{ storageLocationGuids: unknown; binNumbersByLocationGuid?: unknown }>()
      .catch(() => ({ storageLocationGuids: undefined, binNumbersByLocationGuid: undefined }));
    if (
      !Array.isArray(storageLocationGuids) ||
      storageLocationGuids.length > PRESET_FILL_STORAGE_LOCATIONS_MAX ||
      !storageLocationGuids.every(
        (locationGuid) =>
          typeof locationGuid === "string" && UUID_PATTERN.test(locationGuid),
      )
    ) {
      return c.json({ success: false, message: "Invalid locations." }, 400);
    }
    if (
      binNumbersByLocationGuid !== undefined &&
      (typeof binNumbersByLocationGuid !== "object" ||
        binNumbersByLocationGuid === null ||
        !Object.values(binNumbersByLocationGuid).every(
          (binNumbers) => Array.isArray(binNumbers) && binNumbers.every(isValidBinNumber),
        ))
    ) {
      return c.json({ success: false, message: "Invalid bins." }, 400);
    }
    const assignsBins =
      binNumbersByLocationGuid !== undefined &&
      isFeatureEnabled("storagePlanBins", { orgId, isStaff: await isPlatformStaff(c.get("userId")) });
    const requestedGuids = [...new Set(storageLocationGuids as string[])];
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const target = await tx.query.binSets.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
        columns: { id: true, fillStorageLocationBins: true },
      });
      if (!target) return { message: "Set not found.", success: false };
      if (
        requestedGuids.length > 0 &&
        !(await orgHasFeature(tx, orgId, "storage"))
      ) {
        return {
          success: false,
          message: STORAGE_UPGRADE_MESSAGE,
          upgradeRequired: true,
        };
      }
      const locations =
        requestedGuids.length > 0
          ? await tx
              .select({ id: storageLocations.id, guid: storageLocations.guid })
              .from(storageLocations)
              .where(
                and(
                  inArray(storageLocations.guid, requestedGuids),
                  eq(storageLocations.orgId, orgId),
                  eq(storageLocations.isDeleted, false),
                ),
              )
          : [];
      const idsByGuid = new Map(
        locations.map((location) => [location.guid!, location.id]),
      );
      if (idsByGuid.size !== requestedGuids.length) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const requestedBinNumbers = new Map(
        assignsBins ? Object.entries(binNumbersByLocationGuid as Record<string, number[]>) : [],
      );
      const fillStorageLocationBins = Object.fromEntries(
        requestedGuids.flatMap((locationGuid) => {
          const locationId = idsByGuid.get(locationGuid)!;
          const binNumbers = assignsBins
            ? [...new Set(requestedBinNumbers.get(locationGuid) ?? [])]
            : assignedBinNumbers(target.fillStorageLocationBins, locationId);
          return binNumbers.length === 0 ? [] : [[locationId, binNumbers]];
        }),
      );
      await tx
        .update(binSets)
        .set({
          fillStorageLocationIds: requestedGuids.map(
            (locationGuid) => idsByGuid.get(locationGuid)!,
          ),
          fillStorageLocationBins,
          updatedAt: new Date(),
        })
        .where(eq(binSets.id, target.id));
      await reclaimFillLocations(tx, target.id);
      return loadSets(tx, orgId);
    });
    return c.json(result);
  },
);
