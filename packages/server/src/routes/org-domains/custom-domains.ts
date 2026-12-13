import {
  ORG_CUSTOM_DOMAINS_MAX,
  canManageOrgSettings,
  orgCustomDomainFormSchema,
  type OrgCustomDomainErrorCode,
  type OrgCustomDomainResult,
} from "@magic-vault/shared";
import { and, eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { authQuery } from "../../db";
import { orgCustomDomains } from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import {
  createCloudflareCustomHostname,
  deleteCloudflareCustomHostname,
} from "../../lib/cloudflare-custom-hostnames";
import { ORG_CUSTOM_DOMAIN_AUDIT_ACTIONS } from "../../lib/constants/audit";
import {
  ORG_CUSTOM_DOMAIN_FORBIDDEN_MESSAGE,
  ORG_CUSTOM_DOMAIN_INVALID_MESSAGE,
  ORG_CUSTOM_DOMAIN_LIMIT_REACHED_MESSAGE,
  ORG_CUSTOM_DOMAIN_PLAN_LOCKED_MESSAGE,
  ORG_CUSTOM_DOMAIN_PROVIDER_FAILED_MESSAGE,
  ORG_CUSTOM_DOMAIN_TAKEN_MESSAGE,
  ORG_CUSTOM_DOMAIN_UNAVAILABLE_MESSAGE,
} from "../../lib/constants/org-domains";
import {
  checkCustomDomainProviderState,
  customDomainProviderState,
  forgetOrgStorefrontHosts,
  isCustomDomainAllowed,
  isCustomDomainUsedByOtherOrg,
  isOrgDomainsEnabled,
  ensureOrgSubdomain,
  loadOrgCustomDomainRows,
  loadOrgDomainSettings,
  orgCustomDomainsConfigured,
  orgSubdomainHostnameOf,
} from "../../lib/org-domains";
import { orgHasFeature } from "../../lib/plan-config";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { syncOrgShortLinksInBackground } from "../../lib/short-links";

const FAILURE_MESSAGES: Record<OrgCustomDomainErrorCode, string> = {
  forbidden: ORG_CUSTOM_DOMAIN_FORBIDDEN_MESSAGE,
  unavailable: ORG_CUSTOM_DOMAIN_UNAVAILABLE_MESSAGE,
  planLocked: ORG_CUSTOM_DOMAIN_PLAN_LOCKED_MESSAGE,
  invalid: ORG_CUSTOM_DOMAIN_INVALID_MESSAGE,
  taken: ORG_CUSTOM_DOMAIN_TAKEN_MESSAGE,
  limitReached: ORG_CUSTOM_DOMAIN_LIMIT_REACHED_MESSAGE,
  providerFailed: ORG_CUSTOM_DOMAIN_PROVIDER_FAILED_MESSAGE,
};

function customDomainFailure(c: Context<AppEnv>, errorCode: OrgCustomDomainErrorCode) {
  const result: OrgCustomDomainResult = {
    success: false,
    message: FAILURE_MESSAGES[errorCode],
    errorCode,
  };
  return c.json(result);
}

async function readJsonBody(c: Context<AppEnv>): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

async function customDomainAccessFailure(
  c: Context<AppEnv>,
): Promise<OrgCustomDomainErrorCode | null> {
  if (!canManageOrgSettings(c.get("orgRole"))) return "forbidden";
  const orgId = c.get("orgId");
  const isStaff = await isPlatformStaff(c.get("userId"));
  if (!isOrgDomainsEnabled({ orgId, isStaff }) || !orgCustomDomainsConfigured()) {
    return "unavailable";
  }
  return null;
}

async function loadCustomDomainContext(c: Context<AppEnv>) {
  const orgId = c.get("orgId");
  return authQuery(c.get("jwtClaims"), async (tx) => ({
    site: await ensureOrgSubdomain(tx, orgId),
    domains: await loadOrgCustomDomainRows(tx, orgId),
    hasPlanFeature: await orgHasFeature(tx, orgId, "businessTools"),
  }));
}

function domainGuidParam(c: Context<AppEnv>): string {
  return (c.req.param("guid") ?? "").toLowerCase();
}

function respondWithSettings(c: Context<AppEnv>, data: OrgCustomDomainResult["data"], message: string) {
  forgetOrgStorefrontHosts();
  syncOrgShortLinksInBackground(c.get("orgId"));
  const result: OrgCustomDomainResult = { success: true, message, data };
  return c.json(result);
}

export const orgCustomDomainRouter = new Hono<AppEnv>()
  .post("/", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    const accessFailure = await customDomainAccessFailure(c);
    if (accessFailure) return customDomainFailure(c, accessFailure);
    const input = orgCustomDomainFormSchema.safeParse(await readJsonBody(c));
    if (!input.success || !isCustomDomainAllowed(input.data.hostname)) {
      return customDomainFailure(c, "invalid");
    }
    const hostname = input.data.hostname;
    const orgId = c.get("orgId");
    const { site, domains, hasPlanFeature } = await loadCustomDomainContext(c);
    if (!orgSubdomainHostnameOf(site)) {
      return customDomainFailure(c, "unavailable");
    }
    if (!hasPlanFeature) return customDomainFailure(c, "planLocked");
    if (domains.some((domain) => domain.hostname === hostname)) {
      return customDomainFailure(c, "invalid");
    }
    if (domains.length >= ORG_CUSTOM_DOMAINS_MAX) return customDomainFailure(c, "limitReached");
    if (await isCustomDomainUsedByOtherOrg(orgId, hostname)) {
      return customDomainFailure(c, "taken");
    }
    let creation: Awaited<ReturnType<typeof createCloudflareCustomHostname>>;
    try {
      creation = await createCloudflareCustomHostname(hostname);
    } catch {
      return customDomainFailure(c, "providerFailed");
    }
    if (creation.kind === "taken") return customDomainFailure(c, "taken");
    const providerId = creation.customHostname.id;
    const data = await auditedQuery(c, async (tx, audit) => {
      await tx.insert(orgCustomDomains).values({
        orgId,
        hostname,
        providerId,
        ...customDomainProviderState(creation.customHostname),
      });
      await audit.record({
        entityType: "orgProfile",
        entityId: orgId,
        action: ORG_CUSTOM_DOMAIN_AUDIT_ACTIONS.added,
        after: { hostname },
      });
      return loadOrgDomainSettings(tx, orgId, site, true);
    });
    return respondWithSettings(c, data, "Domain added.");
  })
  .post("/:guid/check", requireAuth, requireOrg, async (c) => {
    const accessFailure = await customDomainAccessFailure(c);
    if (accessFailure) return customDomainFailure(c, accessFailure);
    const orgId = c.get("orgId");
    const { site, domains } = await loadCustomDomainContext(c);
    const domain = domains.find((candidate) => candidate.guid === domainGuidParam(c));
    if (!domain) return customDomainFailure(c, "unavailable");
    let providerState: Awaited<ReturnType<typeof checkCustomDomainProviderState>>;
    try {
      providerState = await checkCustomDomainProviderState(domain);
    } catch {
      return customDomainFailure(c, "providerFailed");
    }
    const data = await authQuery(c.get("jwtClaims"), async (tx) => {
      await tx
        .update(orgCustomDomains)
        .set({ ...providerState, updatedAt: new Date() })
        .where(and(eq(orgCustomDomains.orgId, orgId), eq(orgCustomDomains.id, domain.id)));
      return loadOrgDomainSettings(tx, orgId, site, true);
    });
    return respondWithSettings(c, data, "Checked.");
  })
  .delete("/:guid", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    if (!canManageOrgSettings(c.get("orgRole"))) return customDomainFailure(c, "forbidden");
    const orgId = c.get("orgId");
    const { site, domains } = await loadCustomDomainContext(c);
    const domain = domains.find((candidate) => candidate.guid === domainGuidParam(c));
    if (!domain) return customDomainFailure(c, "unavailable");
    try {
      await deleteCloudflareCustomHostname(domain.providerId);
    } catch {
      return customDomainFailure(c, "providerFailed");
    }
    const data = await auditedQuery(c, async (tx, audit) => {
      await tx
        .delete(orgCustomDomains)
        .where(and(eq(orgCustomDomains.orgId, orgId), eq(orgCustomDomains.id, domain.id)));
      await audit.record({
        entityType: "orgProfile",
        entityId: orgId,
        action: ORG_CUSTOM_DOMAIN_AUDIT_ACTIONS.removed,
        before: { hostname: domain.hostname },
      });
      return loadOrgDomainSettings(tx, orgId, site, true);
    });
    return respondWithSettings(c, data, "Domain removed.");
  });
