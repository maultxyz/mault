import {
  STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE,
  type StorageLocationCreateResult,
} from "@magic-vault/shared";
import { and, count, eq, sql } from "drizzle-orm";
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
  const [{ liveLocations }] = await tx
    .select({ liveLocations: count() })
    .from(storageLocations)
    .where(and(eq(storageLocations.orgId, orgId), eq(storageLocations.isDeleted, false)));
  const storageLocationLimit = getAppLimits().storageLocationsPerOrg;
  if (liveLocations + newLocationCount <= storageLocationLimit) return null;
  return {
    success: false,
    errorCode: STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE,
    storageLocationLimit,
    message: `An organization can have up to ${storageLocationLimit} storage locations.`,
  };
}
