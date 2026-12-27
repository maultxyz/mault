import { Hono } from "hono";
import { getOwnAuth } from "../../auth/own-auth-instance";
import { authQuery } from "../../db";
import { purgeOrgServerData, purgeOrgData } from "../../lib/org-purge";
import {
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  requireOrgRole,
  type AppEnv,
} from "../../middleware/auth";
import {
  deleteScanImagePrefix,
  orgScanImagePrefix,
} from "../../lib/scan-images";
import { detachOrgScanStats } from "../../lib/scan-stats";
import { authErrorResponse } from "./shared";
import { removeOrgScanPhotoZips } from "../../lib/scan-photo-zip-files";

export const deleteOrganizationRoute = new Hono<AppEnv>().delete(
  "/organizations",
  requireAuth,
  rejectAccountChangesWhileImpersonating,
  requireOrg,
  requireOrgRole("owner"),
  async (c) => {
    const orgId = c.get("orgId");
    try {
      await authQuery(c.get("jwtClaims"), async (tx) => {
        await purgeOrgData(tx, orgId);
        await getOwnAuth().deleteOrganisation({
          organisationId: orgId,
          actorUserId: c.get("userId"),
        });
      });
      await purgeOrgServerData(orgId);
      await detachOrgScanStats(orgId);
      deleteScanImagePrefix(orgScanImagePrefix(orgId));
      removeOrgScanPhotoZips(orgId);
      return c.json({ success: true, data: null });
    } catch (err) {
      const { message, status } = authErrorResponse(err);
      return c.json({ success: false, message }, status);
    }
  },
);
