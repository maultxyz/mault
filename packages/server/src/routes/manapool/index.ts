import {
  manapoolAuthorizationRequestSchema,
  manapoolRemovalRequestSchema,
  manapoolUploadRequestSchema,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import {
  MANAPOOL_INVALID_REMOVAL_MESSAGE,
  MANAPOOL_INVALID_UPLOAD_MESSAGE,
  MANAPOOL_MANAGER_ROLES,
  MANAPOOL_MANAGERS_ONLY_MESSAGE,
  MANAPOOL_NOT_CONFIGURED_MESSAGE,
  MANAPOOL_NOT_CONNECTED_MESSAGE,
  MANAPOOL_UNAVAILABLE_MESSAGE,
} from "../../lib/constants/manapool";
import { startManapoolAuthorization } from "../../lib/manapool/authorizations";
import { isManapoolAvailableFor } from "../../lib/manapool/availability";
import {
  disconnectManapool,
  hasManapoolConnection,
  loadManapoolConnectionStatus,
} from "../../lib/manapool/connection";
import { manapoolOAuthConfig } from "../../lib/manapool/oauth";
import { checkManapoolListingsForRequest } from "../../lib/manapool/listing-check";
import { importManapoolOrdersToShip } from "../../lib/manapool/order-import";
import { removeCopiesFromManapool } from "../../lib/manapool/removal";
import { removeManapoolOrderWebhook } from "../../lib/manapool/order-sync";
import { uploadReadyCopiesToManapool } from "../../lib/manapool/upload";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

async function isManapoolAvailable(c: Context<AppEnv>): Promise<boolean> {
  return isManapoolAvailableFor(c.get("orgId"), await isPlatformStaff(c.get("userId")));
}

function canManage(c: Context<AppEnv>): boolean {
  return MANAPOOL_MANAGER_ROLES.includes(c.get("orgRole"));
}

function unavailable(c: Context<AppEnv>) {
  return c.json({ success: false, message: MANAPOOL_UNAVAILABLE_MESSAGE }, 404);
}

function managersOnly(c: Context<AppEnv>) {
  return c.json({ success: false, message: MANAPOOL_MANAGERS_ONLY_MESSAGE });
}

export const manapoolRouter = new Hono<AppEnv>()
  .get("/connection", requireAuth, requireOrg, async (c) => {
    if (!(await isManapoolAvailable(c))) return unavailable(c);
    const data = await loadManapoolConnectionStatus(c.get("orgId"), canManage(c));
    return c.json({ success: true, data });
  })
  .post("/authorizations", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!(await isManapoolAvailable(c))) return unavailable(c);
    if (!canManage(c)) return managersOnly(c);
    const config = manapoolOAuthConfig();
    if (!config) return c.json({ success: false, message: MANAPOOL_NOT_CONFIGURED_MESSAGE });
    const input = manapoolAuthorizationRequestSchema.safeParse(await c.req.json().catch(() => ({})));
    const returnTo = input.success ? input.data.returnTo : "web";
    const authorizeUrl = startManapoolAuthorization(config, c.get("orgId"), c.get("userId"), returnTo);
    return c.json({ success: true, data: { authorizeUrl } });
  })
  .delete("/connection", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!(await isManapoolAvailable(c))) return unavailable(c);
    if (!canManage(c)) return managersOnly(c);
    const orgId = c.get("orgId");
    await removeManapoolOrderWebhook(orgId);
    await disconnectManapool(orgId);
    return c.json({ success: true, data: await loadManapoolConnectionStatus(orgId, true) });
  })
  .post("/uploads", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!(await isManapoolAvailable(c))) return unavailable(c);
    if (!canManage(c)) return managersOnly(c);
    if (!(await hasManapoolConnection(c.get("orgId")))) {
      return c.json({ success: false, message: MANAPOOL_NOT_CONNECTED_MESSAGE });
    }
    const input = manapoolUploadRequestSchema.safeParse(await c.req.json().catch(() => ({})));
    if (!input.success) return c.json({ success: false, message: MANAPOOL_INVALID_UPLOAD_MESSAGE }, 400);
    return c.json({ success: true, data: await uploadReadyCopiesToManapool(c, input.data.scanIds ?? null) });
  })
  .post("/removals", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!(await isManapoolAvailable(c))) return unavailable(c);
    if (!canManage(c)) return managersOnly(c);
    if (!(await hasManapoolConnection(c.get("orgId")))) {
      return c.json({ success: false, message: MANAPOOL_NOT_CONNECTED_MESSAGE });
    }
    const input = manapoolRemovalRequestSchema.safeParse(await c.req.json().catch(() => ({})));
    if (!input.success) return c.json({ success: false, message: MANAPOOL_INVALID_REMOVAL_MESSAGE }, 400);
    return c.json({ success: true, data: await removeCopiesFromManapool(c, input.data.scanIds) });
  })
  .post("/listing-checks", requireAuth, requireOrg, async (c) => {
    if (!(await isManapoolAvailable(c))) return unavailable(c);
    if (!canManage(c)) return managersOnly(c);
    if (!(await hasManapoolConnection(c.get("orgId")))) {
      return c.json({ success: false, message: MANAPOOL_NOT_CONNECTED_MESSAGE });
    }
    return c.json({ success: true, data: await checkManapoolListingsForRequest(c) });
  })
  .post("/order-imports", requireAuth, requireOrg, async (c) => {
    if (!(await isManapoolAvailable(c))) return unavailable(c);
    if (!canManage(c)) return managersOnly(c);
    if (!(await hasManapoolConnection(c.get("orgId")))) {
      return c.json({ success: false, message: MANAPOOL_NOT_CONNECTED_MESSAGE });
    }
    return c.json({ success: true, data: await importManapoolOrdersToShip(c) });
  });
