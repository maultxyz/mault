import {
  canManageOrgSettings,
  orgStorefrontCatalogFormSchema,
  orgSubdomainFormSchema,
  type OrgCustomDomainResult,
  type OrgDomainSettingsResult,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { authQuery } from "../../db";
import { orgProfiles } from "../../db/schema";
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
  findDomainShopCatalogByGuid,
  isOrgDomainsEnabled,
  isOrgSubdomainUsedByOtherOrg,
  loadOrgDomainSettings,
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
            await findOrgProfileRow(tx, orgId),
            canManageOrgSettings(c.get("orgRole")),
          ),
        )
      : null;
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
      const profile = await findOrgProfileRow(tx, orgId);
      if (!profile) return null;
      await tx
        .update(orgProfiles)
        .set({ subdomain, updatedAt: new Date() })
        .where(eq(orgProfiles.orgId, orgId));
      await audit.record({
        entityType: "orgProfile",
        entityId: orgId,
        action: ORG_CUSTOM_DOMAIN_AUDIT_ACTIONS.subdomainChanged,
        before: { subdomain: profile.subdomain },
        after: { subdomain },
      });
      return {
        handle: profile.handle,
        settings: await loadOrgDomainSettings(tx, orgId, { ...profile, subdomain }, true),
      };
    });
    if (!saved) return domainSettingsFailure(c, "unavailable", ORG_CUSTOM_DOMAIN_UNAVAILABLE_MESSAGE);
    forgetOrgProfile(saved.handle);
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
        const profile = await findOrgProfileRow(tx, orgId);
        if (!profile) return null;
        const catalog = requestedGuid
          ? await findDomainShopCatalogByGuid(tx, orgId, requestedGuid)
          : null;
        if (requestedGuid && !catalog) return null;
        const domainShopCatalogId = catalog?.id ?? null;
        await tx
          .update(orgProfiles)
          .set({ domainShopCatalogId, updatedAt: new Date() })
          .where(eq(orgProfiles.orgId, orgId));
        await audit.record({
          entityType: "orgProfile",
          entityId: orgId,
          action: ORG_CUSTOM_DOMAIN_AUDIT_ACTIONS.storefrontCatalogChanged,
          before: { domainShopCatalogId: profile.domainShopCatalogId },
          after: { domainShopCatalogId },
        });
        return {
          handle: profile.handle,
          settings: await loadOrgDomainSettings(tx, orgId, { ...profile, domainShopCatalogId }, true),
        };
      });
      if (!saved) return domainSettingsFailure(c, "invalid", ORG_CUSTOM_DOMAIN_INVALID_MESSAGE);
      forgetOrgProfile(saved.handle);
      const result: OrgCustomDomainResult = { success: true, message: "Saved.", data: saved.settings };
      return c.json(result);
    },
  );
