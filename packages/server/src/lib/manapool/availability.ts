import { db } from "../../db";
import { isFeatureEnabled } from "../feature-flags";
import { orgHasFeature } from "../plan-config";

export async function isManapoolAvailableFor(orgId: string, isStaff: boolean): Promise<boolean> {
  return (
    isFeatureEnabled("marketplaceListings", { orgId, isStaff }) &&
    isFeatureEnabled("manapoolSync", { orgId, isStaff }) &&
    (await orgHasFeature(db, orgId, "businessTools"))
  );
}
