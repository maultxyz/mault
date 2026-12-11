import { DEVICE_NAME_MAX_LENGTH } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { devices } from "../../db/schema";
import {
  DAILY_CREATION_WINDOW,
  DEVICE_CREATIONS_PER_DAY,
  DEVICES_PER_ORG_LIMIT,
} from "../../lib/constants/org-creation-limits";
import { orgCreationLimitMessage } from "../../lib/org-creation-limits";
import { ensureOrgSubdomain } from "../../lib/org-domains";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { isSorterLedsEnabledFor, toDevice, withSorterLedFields } from "./shared";

export const createDeviceRoute = new Hono<AppEnv>().post(
  "/",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req
      .json<{ name?: unknown }>()
      .catch(() => ({ name: undefined }));
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length > DEVICE_NAME_MAX_LENGTH) {
      return c.json(
        {
          success: false,
          message: `Name must be 1 to ${DEVICE_NAME_MAX_LENGTH} characters.`,
        },
        400,
      );
    }
    const isSorterLedsEnabled = await isSorterLedsEnabledFor(c);
    await authQuery(c.get("jwtClaims"), (tx) => ensureOrgSubdomain(tx, orgId));
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const limitMessage = await orgCreationLimitMessage(tx, {
        table: devices,
        orgIdColumn: devices.orgId,
        createdAtColumn: devices.createdAt,
        liveRowCondition: sql`${devices.isDeleted} = false`,
        lockName: "devices",
        orgId,
        maxLiveRows: DEVICES_PER_ORG_LIMIT,
        maxRowsCreatedPerWindow: DEVICE_CREATIONS_PER_DAY,
        creationWindow: DAILY_CREATION_WINDOW,
        pluralEntityName: "sorters",
      });
      if (limitMessage) return { success: false, message: limitMessage };
      const [inserted] = await tx
        .insert(devices)
        .values({ orgId, ...(name ? { name } : {}) })
        .returning();
      return {
        success: true,
        message: "Created device.",
        data: withSorterLedFields(toDevice(inserted), isSorterLedsEnabled),
      };
    });
    return c.json(result);
  },
);
