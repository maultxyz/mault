import {
  canManageOrgSettings,
  orgProfileFormSchema,
  type OrgProfileSaveErrorCode,
  type OrgProfileSaveResult,
  type Result,
  type OrgProfileSettings,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { authQuery } from "../../db";
import {
  ORG_PROFILE_FORBIDDEN_MESSAGE,
  ORG_PROFILE_HANDLE_TAKEN_MESSAGE,
  ORG_PROFILE_INVALID_MESSAGE,
  ORG_PROFILE_SOURCES_INVALID_MESSAGE,
} from "../../lib/constants/org-profiles";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  findOrgProfileRow,
  forgetOrgProfile,
  isHandleClaimedByOtherOrg,
  isHandleFreeInShortener,
  loadOrgProfileSettings,
  resolveShopCatalogIds,
  resolveShowcaseCollectionCardIds,
  saveOrgProfileRow,
  syncOrgProfileShortLink,
  toOrgProfile,
} from "../../lib/org-profiles";
import { ensureOrgSubdomain } from "../../lib/org-domains";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { syncOrgShortLinksInBackground } from "../../lib/short-links";

function saveFailure(
  c: Context<AppEnv>,
  errorCode: OrgProfileSaveErrorCode,
  message: string,
) {
  const result: OrgProfileSaveResult = { success: false, message, errorCode };
  return c.json(result);
}

async function readJsonBody(c: Context<AppEnv>): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

async function canUseProfileContact(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("profileContact", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export const orgProfileRouter = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const showsContact = await canUseProfileContact(c);
    const data = await authQuery(c.get("jwtClaims"), (tx) =>
      loadOrgProfileSettings(tx, orgId, canManageOrgSettings(c.get("orgRole")), showsContact),
    );
    const result: Result<OrgProfileSettings> = { success: true, message: "Loaded.", data };
    return c.json(result);
  })
  .put("/", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!canManageOrgSettings(c.get("orgRole"))) {
      return saveFailure(c, "forbidden", ORG_PROFILE_FORBIDDEN_MESSAGE);
    }
    const input = orgProfileFormSchema.safeParse(await readJsonBody(c));
    if (!input.success) return saveFailure(c, "invalid", ORG_PROFILE_INVALID_MESSAGE);
    const orgId = c.get("orgId");
    const jwtClaims = c.get("jwtClaims");
    const showsContact = await canUseProfileContact(c);
    const previous = await authQuery(jwtClaims, (tx) => findOrgProfileRow(tx, orgId));
    const claimsNewShortCode =
      input.data.isPublished && (!previous?.isPublished || previous.handle !== input.data.handle);
    if (claimsNewShortCode && !(await isHandleFreeInShortener(input.data.handle))) {
      return saveFailure(c, "handleTaken", ORG_PROFILE_HANDLE_TAKEN_MESSAGE);
    }
    const outcome = await authQuery(jwtClaims, async (tx) => {
      if (await isHandleClaimedByOtherOrg(tx, orgId, input.data.handle)) {
        return { errorCode: "handleTaken" as const };
      }
      const showcaseCollectionCardIds = await resolveShowcaseCollectionCardIds(
        tx,
        orgId,
        input.data.showcaseScanIds,
      );
      const shopCatalogIds = await resolveShopCatalogIds(tx, orgId, input.data.shopCatalogGuids);
      if (!showcaseCollectionCardIds || !shopCatalogIds) {
        return { errorCode: "sourcesInvalid" as const };
      }
      const saved = await saveOrgProfileRow(
        tx,
        orgId,
        { ...input.data, contact: showsContact ? input.data.contact : undefined },
        { showcaseCollectionCardIds, shopCatalogIds },
      );
      await ensureOrgSubdomain(tx, orgId);
      await syncOrgProfileShortLink(tx, { previous: previous ?? null, next: saved });
      return { profile: await toOrgProfile(tx, saved, showsContact) };
    });
    if (previous) forgetOrgProfile(previous.handle);
    forgetOrgProfile(input.data.handle);
    syncOrgShortLinksInBackground(orgId);
    if (outcome.errorCode === "handleTaken") {
      return saveFailure(c, "handleTaken", ORG_PROFILE_HANDLE_TAKEN_MESSAGE);
    }
    if (outcome.errorCode === "sourcesInvalid") {
      return saveFailure(c, "sourcesInvalid", ORG_PROFILE_SOURCES_INVALID_MESSAGE);
    }
    const result: OrgProfileSaveResult = {
      success: true,
      message: "Saved.",
      data: outcome.profile,
    };
    return c.json(result);
  });
