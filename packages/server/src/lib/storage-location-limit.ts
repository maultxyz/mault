import {
  STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE,
  STORAGE_LOCATION_CREATIONS_PER_HOUR_MIN,
  STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE,
  type StorageLocationCreateResult,
} from "@magic-vault/shared";
import { eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { storageLocations } from "../db/schema";
import { getAppLimits } from "./app-limits";
import { STORAGE_LOCATION_LIMIT_LOCK_PREFIX } from "./constants/app-settings";

export async function storageLocationLimitReachedResult(
  tx: Transaction,
  orgId: string,
  newLocationCount: number,
): Promise<StorageLocationCreateResult<never> | null> {
  await tx.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`${STORAGE_LOCATION_LIMIT_LOCK_PREFIX}${orgId}`}))`,
  );
  const [{ liveLocations, locationsCreatedThisHour }] = await tx
    .select({
      liveLocations: sql<number>`count(*) FILTER (WHERE ${storageLocations.isDeleted} = false)`.mapWith(Number),
      locationsCreatedThisHour: sql<number>`count(*) FILTER (WHERE ${storageLocations.createdAt} > now() - interval '1 hour')`.mapWith(Number),
    })
    .from(storageLocations)
    .where(eq(storageLocations.orgId, orgId));
  const storageLocationLimit = getAppLimits().storageLocationsPerOrg;
  if (liveLocations + newLocationCount > storageLocationLimit) {
    return {
      success: false,
      errorCode: STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE,
      storageLocationLimit,
      message: `An organization can have up to ${storageLocationLimit} storage locations.`,
    };
  }
  const storageLocationsPerHour = Math.max(storageLocationLimit, STORAGE_LOCATION_CREATIONS_PER_HOUR_MIN);
  if (locationsCreatedThisHour + newLocationCount > storageLocationsPerHour) {
    return {
      success: false,
      errorCode: STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE,
      storageLocationLimit: storageLocationsPerHour,
      message: `Up to ${storageLocationsPerHour} storage locations can be created per hour. Try again later.`,
    };
  }
  return null;
}
