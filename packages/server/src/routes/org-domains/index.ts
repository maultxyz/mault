import {
  canManageOrgSettings,
  orgStorefrontCatalogFormSchema,
  orgSubdomainFormSchema,
  type OrgCustomDomainResult,
  type OrgDomainSettingsResult,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { authQuery } from "../../db";
import { auditedQuery } from "../../lib/audit/audited-query";
import { ORG_CUSTOM_DOMAIN_AUDIT_ACTIONS } from "../../lib/constants/audit";
import {
  ORG_CUSTOM_DOMAIN_FORBIDDEN_MESSAGE,
  ORG_CUSTOM_DOMAIN_INVALID_MESSAGE,
  ORG_SUBDOMAIN_INVALID_MESSAGE,
  ORG_SUBDOMAIN_TAKEN_MESSAGE,
  ORG_CUSTOM_DOMAIN_UNAVAILABLE_MESSAGE,
} from "../../lib/constants/org-domains";
import {
  ensureOrgSubdomain,
  findDomainShopCatalogByGuid,
  findOrgDomainSite,
  forgetOrgStorefrontHosts,
  isOrgDomainsEnabled,
  isOrgSubdomainUsedByOtherOrg,
  loadOrgDomainSettings,
  saveOrgDomainSite,
} from "../../lib/org-domains";
import { findOrgProfileRow, forgetOrgProfile } from "../../lib/org-profiles";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { orgCustomDomainRouter } from "./custom-domains";
import { syncOrgShortLinksInBackground } from "../../lib/short-links";

async function readJsonBody(c: Context<AppEnv>): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

function domainSettingsFailure(
  c: Context<AppEnv>,
  errorCode: "forbidden" | "unavailable" | "invalid" | "taken",
  message: string,
) {
  const result: OrgCustomDomainResult = { success: false, message, errorCode };
  return c.json(result);
}

function forgetOrgPublicPages(orgId: string, handle: string | null) {
  forgetOrgStorefrontHosts();
  if (handle) forgetOrgProfile(handle);
  syncOrgShortLinksInBackground(orgId);
}

export const orgDomainsRouter = new Hono<AppEnv>()
  .route("/custom-domains", orgCustomDomainRouter)
  .get("/", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const isEnabled = isOrgDomainsEnabled({ orgId, isStaff: await isPlatformStaff(c.get("userId")) });
    const data = isEnabled
      ? await authQuery(c.get("jwtClaims"), async (tx) =>
          loadOrgDomainSettings(
            tx,
            orgId,
            await ensureOrgSubdomain(tx, orgId),
            canManageOrgSettings(c.get("orgRole")),
          ),
        )
      : null;
    if (data) syncOrgShortLinksInBackground(orgId);
    const result: OrgDomainSettingsResult = { success: true, message: "Loaded.", data };
    return c.json(result);
  })
  .put("/subdomain", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!canManageOrgSettings(c.get("orgRole"))) {
      return domainSettingsFailure(c, "forbidden", ORG_CUSTOM_DOMAIN_FORBIDDEN_MESSAGE);
    }
    const orgId = c.get("orgId");
    if (!isOrgDomainsEnabled({ orgId, isStaff: await isPlatformStaff(c.get("userId")) })) {
      return domainSettingsFailure(c, "unavailable", ORG_CUSTOM_DOMAIN_UNAVAILABLE_MESSAGE);
    }
    const input = orgSubdomainFormSchema.safeParse(await readJsonBody(c));
    if (!input.success) return domainSettingsFailure(c, "invalid", ORG_SUBDOMAIN_INVALID_MESSAGE);
    const subdomain = input.data.subdomain;
    if (await isOrgSubdomainUsedByOtherOrg(orgId, subdomain)) {
      return domainSettingsFailure(c, "taken", ORG_SUBDOMAIN_TAKEN_MESSAGE);
    }
    const saved = await auditedQuery(c, async (tx, audit) => {
      const previous = await findOrgDomainSite(tx, orgId);
      const site = await saveOrgDomainSite(tx, orgId, { subdomain });
      await audit.record({
        entityType: "orgProfile",
        entityId: orgId,
        action: ORG_CUSTOM_DOMAIN_AUDIT_ACTIONS.subdomainChanged,
        before: { subdomain: previous.subdomain },
        after: { subdomain },
      });
      return {
        handle: (await findOrgProfileRow(tx, orgId))?.handle ?? null,
        settings: await loadOrgDomainSettings(tx, orgId, site, true),
      };
    });
    forgetOrgPublicPages(orgId, saved.handle);
    const result: OrgCustomDomainResult = { success: true, message: "Saved.", data: saved.settings };
    return c.json(result);
  })
  .put(
    "/storefront-catalog",
    requireAuth,
    rejectAccountChangesWhileImpersonating,
    requireOrg,
    async (c) => {
      if (!canManageOrgSettings(c.get("orgRole"))) {
        return domainSettingsFailure(c, "forbidden", ORG_CUSTOM_DOMAIN_FORBIDDEN_MESSAGE);
      }
      const orgId = c.get("orgId");
      if (!isOrgDomainsEnabled({ orgId, isStaff: await isPlatformStaff(c.get("userId")) })) {
        return domainSettingsFailure(c, "unavailable", ORG_CUSTOM_DOMAIN_UNAVAILABLE_MESSAGE);
      }
      const input = orgStorefrontCatalogFormSchema.safeParse(await readJsonBody(c));
      if (!input.success) {
        return domainSettingsFailure(c, "invalid", ORG_CUSTOM_DOMAIN_INVALID_MESSAGE);
      }
      const requestedGuid = input.data.shopCatalogGuid;
      const saved = await auditedQuery(c, async (tx, audit) => {
        const catalog = requestedGuid
          ? await findDomainShopCatalogByGuid(tx, orgId, requestedGuid)
          : null;
        if (requestedGuid && !catalog) return null;
        const domainShopCatalogId = catalog?.id ?? null;
        const previous = await findOrgDomainSite(tx, orgId);
        const site = await saveOrgDomainSite(tx, orgId, { domainShopCatalogId });
        await audit.record({
          entityType: "orgProfile",
          entityId: orgId,
          action: ORG_CUSTOM_DOMAIN_AUDIT_ACTIONS.storefrontCatalogChanged,
          before: { domainShopCatalogId: previous.domainShopCatalogId },
          after: { domainShopCatalogId },
        });
        return {
          handle: (await findOrgProfileRow(tx, orgId))?.handle ?? null,
          settings: await loadOrgDomainSettings(tx, orgId, site, true),
        };
      });
      if (!saved) return domainSettingsFailure(c, "invalid", ORG_CUSTOM_DOMAIN_INVALID_MESSAGE);
      forgetOrgPublicPages(orgId, saved.handle);
      const result: OrgCustomDomainResult = { success: true, message: "Saved.", data: saved.settings };
      return c.json(result);
    },
  );
