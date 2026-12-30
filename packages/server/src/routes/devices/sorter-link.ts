import {
  SORTER_LINK_CLOSE_REVOKED,
  type SorterLinkCredentials,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { devices } from "../../db/schema";
import { getSorterLinkUrl } from "../../lib/constants/urls";
import { getDeviceByGuid } from "../../lib/devices";
import {
  closeDeviceLink,
  generateSorterLinkToken,
  getSorterLinkStatus,
  hashSorterLinkToken,
} from "../../lib/sorter-link";
import { announceSortersChanged } from "../../lib/sorter-changes";
import { rejectAccountChangesWhileImpersonating, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

export const listSorterLinksRoute = new Hono<AppEnv>().get(
  "/sorter-links",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const rows = await authQuery(c.get("jwtClaims"), (tx) =>
      tx.query.devices.findMany({
        columns: { guid: true, sorterLinkTokenHash: true },
        where: (t, { and, eq }) =>
          and(eq(t.orgId, orgId), eq(t.isDeleted, false)),
      }),
    );
    return c.json({
      success: true,
      message: "Loaded sorter links.",
      data: rows.map((row) =>
        getSorterLinkStatus(row.guid!, row.sorterLinkTokenHash !== null),
      ),
    });
  },
);

export const createSorterLinkRoute = new Hono<AppEnv>().post(
  "/:guid/sorter-link",
  requireAuth,
  rejectAccountChangesWhileImpersonating,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const token = generateSorterLinkToken();
    const found = await authQuery(c.get("jwtClaims"), async (tx) => {
      const device = await getDeviceByGuid(tx, orgId, guid);
      if (!device) return false;
      await tx
        .update(devices)
        .set({
          sorterLinkTokenHash: hashSorterLinkToken(token),
          updatedAt: new Date(),
        })
        .where(eq(devices.id, device.id));
      return true;
    });
    if (!found) {
      return c.json({ success: false, message: "Device not found." }, 404);
    }
    closeDeviceLink(guid, SORTER_LINK_CLOSE_REVOKED);
    announceSortersChanged(orgId);
    const data: SorterLinkCredentials = { token, url: getSorterLinkUrl() };
    return c.json({ success: true, message: "Created sorter link.", data });
  },
);

export const deleteSorterLinkRoute = new Hono<AppEnv>().delete(
  "/:guid/sorter-link",
  requireAuth,
  rejectAccountChangesWhileImpersonating,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const found = await authQuery(c.get("jwtClaims"), async (tx) => {
      const device = await getDeviceByGuid(tx, orgId, guid);
      if (!device) return false;
      await tx
        .update(devices)
        .set({ sorterLinkTokenHash: null, updatedAt: new Date() })
        .where(eq(devices.id, device.id));
      return true;
    });
    if (!found) {
      return c.json({ success: false, message: "Device not found." }, 404);
    }
    closeDeviceLink(guid, SORTER_LINK_CLOSE_REVOKED);
    announceSortersChanged(orgId);
    return c.json({ success: true, message: "Removed sorter link." });
  },
);
