import {
  canManageOrgSettings,
  lookingForListSaveSchema,
  type LookingForListSaveErrorCode,
  type LookingForListSaveResult,
  type LookingForListSettings,
  type Result,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { authQuery } from "../../db";
import { auditedQuery } from "../../lib/audit/audited-query";
import {
  LOOKING_FOR_LIST_FORBIDDEN_MESSAGE,
  LOOKING_FOR_LIST_INVALID_MESSAGE,
  LOOKING_FOR_LIST_UNAVAILABLE_MESSAGE,
} from "../../lib/constants/looking-for-list";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  hydrateLookingForCards,
  readLookingForCardRefs,
  saveLookingForCards,
} from "../../lib/looking-for-list";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

function saveFailure(
  c: Context<AppEnv>,
  errorCode: LookingForListSaveErrorCode,
  message: string,
) {
  const result: LookingForListSaveResult = { success: false, message, errorCode };
  return c.json(result);
}

async function isLookingForListEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("lookingForList", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export const lookingForListRouter = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, async (c) => {
    const isEnabled = await isLookingForListEnabled(c);
    const refs = isEnabled
      ? await authQuery(c.get("jwtClaims"), (tx) => readLookingForCardRefs(tx, c.get("orgId")))
      : [];
    const data: LookingForListSettings = {
      cards: await hydrateLookingForCards(refs),
      canEdit: isEnabled && canManageOrgSettings(c.get("orgRole")),
    };
    const result: Result<LookingForListSettings> = { success: true, message: "Loaded.", data };
    return c.json(result);
  })
  .put("/", requireAuth, requireOrg, async (c) => {
    if (!(await isLookingForListEnabled(c))) {
      return saveFailure(c, "unavailable", LOOKING_FOR_LIST_UNAVAILABLE_MESSAGE);
    }
    if (!canManageOrgSettings(c.get("orgRole"))) {
      return saveFailure(c, "forbidden", LOOKING_FOR_LIST_FORBIDDEN_MESSAGE);
    }
    const input = lookingForListSaveSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) {
      return saveFailure(c, "invalid", LOOKING_FOR_LIST_INVALID_MESSAGE);
    }
    const cards = await hydrateLookingForCards(input.data.cards);
    await auditedQuery(c, (tx, audit) => saveLookingForCards(tx, audit, c.get("orgId"), cards));
    const result: LookingForListSaveResult = {
      success: true,
      message: "Saved.",
      data: { cards, canEdit: true },
    };
    return c.json(result);
  });
