import { shareLinkUpdateRequestSchema, type ShareLinkKind } from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { auditedQuery } from "../../lib/audit/audited-query";
import {
  findOrIssueCardShareLink,
  forgetVerifiedCardShareLinks,
  listCollectionCardShareLinks,
} from "../../lib/card-share-links";
import { CARD_NOT_FOUND_MESSAGE } from "../../lib/constants/card-share-links";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { closeMonitorLinkStreams, forgetVerifiedMonitorLinks } from "../../lib/monitor-links";
import { forgetSharedStorageReads } from "../../lib/shared-storage-reads-cache";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  listOrgCollectionShareLinks,
  listOrgTradeShareLinks,
  listSubjectShareLinks,
  revokeShareLink,
  updateShareLinkSettings,
} from "../../lib/share-links";
import { shareLinkSettingsChange } from "../../lib/share-link-settings";
import { canChooseShortLinkDomain } from "../../lib/short-link-domains";
import { withShortLinkClickCounts } from "../../lib/short-link-clicks";
import { isShareTokenConfigured } from "../../lib/share-tokens";
import { forgetVerifiedStorageShareLinks } from "../../lib/storage-share-links";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

function forgetShareLinkReads(link: { kind: ShareLinkKind; subjectGuid: string }, linkGuid: string) {
  if (link.kind === "collection") {
    closeMonitorLinkStreams(link.subjectGuid);
    forgetVerifiedMonitorLinks(link.subjectGuid);
  } else if (link.kind === "card") {
    forgetVerifiedCardShareLinks(linkGuid);
  } else {
    forgetVerifiedStorageShareLinks(link.subjectGuid);
    forgetSharedStorageReads(link.subjectGuid);
  }
}

export const shareLinksRouter = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, async (c) => {
    const subjectGuid = c.req.query("subjectGuid") ?? "";
    if (!UUID_PATTERN.test(subjectGuid)) {
      return c.json({ success: false, message: "Invalid subject." }, 400);
    }
    const links = await authQuery(c.get("jwtClaims"), (tx) =>
      listSubjectShareLinks(tx, c.get("orgId"), subjectGuid),
    );
    const data = await withShortLinkClickCounts(links, {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    return c.json({ success: true, data });
  })
  .get("/trade", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const isStaff = await isPlatformStaff(c.get("userId"));
    if (!(await isFeatureEnabled("tradeLinksList", { orgId, isStaff }))) {
      return c.json({ success: false, message: "Not found." }, 404);
    }
    const links = await authQuery(c.get("jwtClaims"), (tx) => listOrgTradeShareLinks(tx, orgId));
    const data = await withShortLinkClickCounts(links, { orgId, isStaff });
    return c.json({ success: true, data });
  })
  .get("/collections", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const isStaff = await isPlatformStaff(c.get("userId"));
    if (!isFeatureEnabled("collectionShareLinksMenu", { orgId, isStaff })) {
      return c.json({ success: false, message: "Not found." }, 404);
    }
    const links = await authQuery(c.get("jwtClaims"), (tx) =>
      listOrgCollectionShareLinks(tx, orgId),
    );
    const data = await withShortLinkClickCounts(links, { orgId, isStaff });
    return c.json({ success: true, data });
  })
  .get("/cards", requireAuth, requireOrg, async (c) => {
    const collectionGuid = c.req.query("collectionGuid") ?? "";
    if (!UUID_PATTERN.test(collectionGuid)) {
      return c.json({ success: false, message: "Invalid collection." }, 400);
    }
    const links = await authQuery(c.get("jwtClaims"), (tx) =>
      listCollectionCardShareLinks(tx, c.get("orgId"), collectionGuid),
    );
    const data = await withShortLinkClickCounts(links, {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    return c.json({ success: true, data });
  })
  .post("/cards/:scanId", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!isShareTokenConfigured()) {
      return c.json({ success: false, message: "Share links are not configured." }, 503);
    }
    const scanId = c.req.param("scanId");
    const data = UUID_PATTERN.test(scanId)
      ? await auditedQuery(c, (tx, audit) =>
          findOrIssueCardShareLink(tx, audit, c.get("orgId"), scanId, c.get("userId")),
        )
      : null;
    if (!data) {
      return c.json({ success: false, message: CARD_NOT_FOUND_MESSAGE }, 404);
    }
    return c.json({ success: true, message: "Card share link ready.", data });
  })
  .put("/:guid", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const isStaff = await isPlatformStaff(c.get("userId"));
    const linkGuid = c.req.param("guid");
    if (!isFeatureEnabled("shareLinkEditing", { orgId, isStaff }) || !UUID_PATTERN.test(linkGuid)) {
      return c.json({ success: false, message: "Share link not found." }, 404);
    }
    const request = shareLinkUpdateRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!request.success) {
      return c.json({ success: false, message: "Invalid link settings." }, 400);
    }
    const change = shareLinkSettingsChange(request.data, {
      allowsLabels: isFeatureEnabled("shareLinkLabels", { orgId, isStaff }),
      allowsStatsVisibility: isFeatureEnabled("shareLinkStatsVisibility", { orgId, isStaff }),
      allowsShortDomain: canChooseShortLinkDomain({ orgId, isStaff }),
    });
    const updated = await auditedQuery(c, (tx, audit) =>
      updateShareLinkSettings(tx, audit, orgId, linkGuid, change),
    );
    if (!updated) {
      return c.json({ success: false, message: "Share link not found." }, 404);
    }
    forgetShareLinkReads(updated, linkGuid);
    return c.json({ success: true, message: "Updated share link." });
  })
  .post("/:guid/revoke", requireAuth, requireOrg, async (c) => {
    const linkGuid = c.req.param("guid");
    const revoked = UUID_PATTERN.test(linkGuid)
      ? await auditedQuery(c, (tx, audit) =>
          revokeShareLink(tx, audit, c.get("orgId"), linkGuid),
        )
      : null;
    if (!revoked) {
      return c.json({ success: false, message: "Share link not found." }, 404);
    }
    forgetShareLinkReads(revoked, linkGuid);
    return c.json({ success: true, message: "Revoked share link." });
  });
