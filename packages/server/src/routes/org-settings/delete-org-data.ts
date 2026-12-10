import { Hono } from "hono";
import { authQuery } from "../../db";
import {
  ActiveSubscriptionError,
  cancelSubscriptionOfDeletedOrganization,
  purgeOrgServerData,
  purgeOrgData,
} from "../../lib/org-purge";
import {
  deleteScanImagePrefix,
  orgScanImagePrefix,
} from "../../lib/scan-images";
import { detachOrgScanStats } from "../../lib/scan-stats";
import {
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  requireOrgRole,
  type AppEnv,
} from "../../middleware/auth";

export const deleteOrgDataRoute = new Hono<AppEnv>().delete(
  "/data",
  requireAuth,
  rejectAccountChangesWhileImpersonating,
  requireOrg,
  requireOrgRole("owner"),
  async (c) => {
    const orgId = c.get("orgId");
    try {
      await cancelSubscriptionOfDeletedOrganization(orgId);
      await authQuery(c.get("jwtClaims"), (tx) => purgeOrgData(tx, orgId));
      await purgeOrgServerData(orgId);
      await detachOrgScanStats(orgId);
      deleteScanImagePrefix(orgScanImagePrefix(orgId));
      return c.json({ success: true, data: null });
    } catch (err) {
      if (err instanceof ActiveSubscriptionError) {
        return c.json({ success: false, message: err.message }, 409);
      }
      console.error(err);
      return c.json(
        { success: false, message: "Failed to delete organization data." },
        500,
      );
    }
  },
);
