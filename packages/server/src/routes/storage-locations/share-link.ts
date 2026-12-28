import {
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  DEFAULT_SHARE_LINK_SHOWS_PRICES,
  DEFAULT_SHARE_LINK_SHOWS_SCANS,
  type StorageShareLink,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { storageLocations } from "../../db/schema";
import {
  allowsLongShareLinks,
  parseShareLinkExpiryDays,
  parseShareLinkExpiryHours,
  parseShareLinkLabel,
  parseShareLinkPurpose,
  shareLinkExpiresInMinutes,
} from "../../lib/share-link-policy";
import { getShareLinkLengths } from "../../lib/share-link-lengths";
import { isShareTokenConfigured } from "../../lib/share-tokens";
import { forgetSharedStorageReads } from "../../lib/shared-storage-reads-cache";
import {
  issueShareLink,
  revokeShareLinksForSubject,
  shareLinkCreationRefusal,
} from "../../lib/share-links";
import { forgetVerifiedStorageShareLinks } from "../../lib/storage-share-links";
import type { ShareLinkRequestBody } from "../../lib/interfaces/share-tokens";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { canChooseShortLinkDomain, configuredShortLinkBaseUrl } from "../../lib/short-link-domains";
import { orgHasFeature } from "../../lib/plan-config";
import { STORAGE_LOCKED_RESULT } from "../../lib/constants/plan-access";
import { STORAGE_LOCATION_NOT_FOUND_MESSAGE } from "../../lib/constants/storage-locations";

export const storageShareLinkRoute = new Hono<AppEnv>()
  .post("/:guid/share-link", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!isShareTokenConfigured()) {
      return c.json(
        { success: false, message: "Share links are not configured." },
        503,
      );
    }
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const body = await c.req
      .json<ShareLinkRequestBody>()
      .catch(() => ({}) as ShareLinkRequestBody);
    const lengths = getShareLinkLengths();
    const expiresInDays = parseShareLinkExpiryDays(body.expiresInDays, lengths);
    const expiresInHours = parseShareLinkExpiryHours(body.expiresInHours);
    if (expiresInDays === null || expiresInHours === undefined) {
      return c.json({ success: false, message: "Invalid expiry." }, 400);
    }
    if (body.showPrices !== undefined && typeof body.showPrices !== "boolean") {
      return c.json({ success: false, message: "Invalid price visibility." }, 400);
    }
    const showsPrices = body.showPrices ?? DEFAULT_SHARE_LINK_SHOWS_PRICES;
    if (body.showsScans !== undefined && typeof body.showsScans !== "boolean") {
      return c.json({ success: false, message: "Invalid scan visibility." }, 400);
    }
    const showsScans = body.showsScans ?? DEFAULT_SHARE_LINK_SHOWS_SCANS;
    if (body.requireGuestContact !== undefined && typeof body.requireGuestContact !== "boolean") {
      return c.json({ success: false, message: "Invalid contact requirement." }, 400);
    }
    const requiresGuestContact =
      body.requireGuestContact ?? DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT;
    if (body.requireGuestAccount !== undefined && typeof body.requireGuestAccount !== "boolean") {
      return c.json({ success: false, message: "Invalid account requirement." }, 400);
    }
    const requiresGuestAccount =
      body.requireGuestAccount ?? DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT;
    const purpose = parseShareLinkPurpose(body.purpose);
    if (!purpose) {
      return c.json({ success: false, message: "Invalid link type." }, 400);
    }
    const requestedLabel = parseShareLinkLabel(body.label);
    if (requestedLabel === undefined) {
      return c.json({ success: false, message: "Invalid link label." }, 400);
    }
    if (body.isPublic !== undefined && typeof body.isPublic !== "boolean") {
      return c.json({ success: false, message: "Invalid link visibility." }, 400);
    }
    if (body.shortDomain !== undefined && typeof body.shortDomain !== "string") {
      return c.json({ success: false, message: "Invalid short link domain." }, 400);
    }
    const isStaff = await isPlatformStaff(c.get("userId"));
    const shortDomain = canChooseShortLinkDomain({ orgId, isStaff })
      ? configuredShortLinkBaseUrl(body.shortDomain)
      : null;
    const label = isFeatureEnabled("shareLinkLabels", { orgId, isStaff }) ? requestedLabel : null;
    const isPublic = body.isPublic === true && isFeatureEnabled("publicShareLinks", { orgId, isStaff });
    const result = await auditedQuery(c, async (tx, audit) => {
      if (!(await orgHasFeature(tx, orgId, "storage"))) {
        return STORAGE_LOCKED_RESULT;
      }
      const [location] = await tx
        .select({ id: storageLocations.id, shareLinkVersion: storageLocations.shareLinkVersion })
        .from(storageLocations)
        .where(
          and(
            eq(storageLocations.guid, guid),
            eq(storageLocations.orgId, orgId),
            eq(storageLocations.isDeleted, false),
          ),
        )
        .for("update");
      if (!location) {
        return { success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE };
      }
      const refusal = await shareLinkCreationRefusal(tx, orgId, "storage", guid);
      if (refusal) return refusal;
      const allowsLongLinks = await allowsLongShareLinks(tx, orgId);
      const issued = await issueShareLink(tx, audit, {
        orgId,
        kind: "storage",
        subjectId: location.id,
        subjectGuid: guid,
        subjectVersion: location.shareLinkVersion,
        purpose,
        showsPrices,
        showsScans,
        requiresGuestContact,
        requiresGuestAccount,
        expiresInMinutes: shareLinkExpiresInMinutes(
          purpose,
          allowsLongLinks,
          { days: expiresInDays, hours: expiresInHours },
          lengths,
        ),
        createdByUserId: c.get("userId"),
        label,
        isPublic,
        shortDomain,
      });
      const data: StorageShareLink = {
        guid: issued.guid,
        token: issued.token,
        shortCode: issued.shortCode,
        shortUrl: issued.shortUrl,
        ...(issued.isPublic ? { isPublic: true } : {}),
        expiresAt: issued.expiresAt.toISOString(),
      };
      return { success: true, message: "Created share link.", data };
    });
    return c.json(result);
  })
  .post("/:guid/share-link/revoke", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const updated = await auditedQuery(c, async (tx, audit) => {
      await revokeShareLinksForSubject(tx, audit, orgId, guid);
      return tx
        .update(storageLocations)
        .set({
          shareLinkVersion: sql`${storageLocations.shareLinkVersion} + 1`,
        })
        .where(
          and(
            eq(storageLocations.guid, guid),
            eq(storageLocations.orgId, orgId),
            eq(storageLocations.isDeleted, false),
          ),
        )
        .returning({ id: storageLocations.id });
    });
    if (updated.length === 0) {
      return c.json({ success: false, message: STORAGE_LOCATION_NOT_FOUND_MESSAGE });
    }
    forgetVerifiedStorageShareLinks(guid);
    forgetSharedStorageReads(guid);
    return c.json({ success: true, message: "Revoked share links." });
  });
