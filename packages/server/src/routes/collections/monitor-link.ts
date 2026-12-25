import {
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  DEFAULT_SHARE_LINK_SHOWS_PRICES,
  DEFAULT_SHARE_LINK_SHOWS_SCANS,
  DEFAULT_SHARE_LINK_SHOWS_STATS,
  type MonitorLink,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { collections } from "../../db/schema";
import {
  closeMonitorLinkStreams,
  forgetVerifiedMonitorLinks,
} from "../../lib/monitor-links";
import {
  issueShareLink,
  revokeShareLinksForSubject,
  shareLinkCreationRefusal,
} from "../../lib/share-links";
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

export const monitorLinkRoute = new Hono<AppEnv>()
  .post("/:guid/monitor-link", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!isShareTokenConfigured()) {
      return c.json(
        { success: false, message: "Monitor links are not configured." },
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
    if (body.showsStats !== undefined && typeof body.showsStats !== "boolean") {
      return c.json({ success: false, message: "Invalid stats visibility." }, 400);
    }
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
    const showsStats = isFeatureEnabled("shareLinkStatsVisibility", { orgId, isStaff })
      ? (body.showsStats ?? DEFAULT_SHARE_LINK_SHOWS_STATS)
      : DEFAULT_SHARE_LINK_SHOWS_STATS;
    const link = await auditedQuery(c, async (tx, audit) => {
      const [collection] = await tx
        .select({ id: collections.id, monitorLinkVersion: collections.monitorLinkVersion })
        .from(collections)
        .where(
          and(
            eq(collections.guid, guid),
            eq(collections.orgId, orgId),
            eq(collections.isDeleted, false),
          ),
        )
        .for("update");
      if (!collection) return null;
      const refusal = await shareLinkCreationRefusal(tx, orgId, "collection", guid);
      if (refusal) return refusal;
      const allowsLongLinks = await allowsLongShareLinks(tx, orgId);
      return issueShareLink(tx, audit, {
        orgId,
        kind: "collection",
        subjectId: collection.id,
        subjectGuid: guid,
        subjectVersion: collection.monitorLinkVersion,
        purpose,
        showsPrices,
        showsScans,
        showsStats,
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
    });
    if (!link) {
      return c.json({ success: false, message: "Collection not found." }, 404);
    }
    if ("success" in link) {
      return c.json(link);
    }
    const { guid: linkGuid, token, shortCode, shortUrl, expiresAt } = link;
    return c.json({
      success: true,
      message: "Created monitor link.",
      data: {
        guid: linkGuid,
        token,
        shortCode,
        shortUrl,
        ...(link.isPublic ? { isPublic: true } : {}),
        expiresAt: expiresAt.toISOString(),
      } satisfies MonitorLink,
    });
  })
  .post("/:guid/monitor-link/revoke", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const updated = await auditedQuery(c, async (tx, audit) => {
      await revokeShareLinksForSubject(tx, audit, orgId, guid);
      return tx
        .update(collections)
        .set({
          monitorLinkVersion: sql`${collections.monitorLinkVersion} + 1`,
        })
        .where(
          and(
            eq(collections.guid, guid),
            eq(collections.orgId, orgId),
            eq(collections.isDeleted, false),
          ),
        )
        .returning({ id: collections.id });
    });
    if (updated.length === 0) {
      return c.json({ success: false, message: "Collection not found." }, 404);
    }
    closeMonitorLinkStreams(guid);
    forgetVerifiedMonitorLinks(guid);
    return c.json({ success: true, message: "Revoked monitor links." });
  });
