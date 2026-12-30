import {
  ORG_CUSTOM_DOMAINS_MAX,
  ORG_SUBDOMAIN_MAX_SUFFIX,
  ORG_CUSTOM_DOMAIN_ROOT_RECORD_NAME,
  httpsOriginFor,
  isHostnameWithinRoot,
  isOrgStorefrontHostname,
  isRootDomainHostname,
  isValidOrgSubdomain,
  normalizeHostname,
  numberedOrgSubdomain,
  orgSubdomainFromName,
  orgSubdomainLabel,
  orgSubdomainHostname,
  type FeatureFlagAudience,
  type OrgCustomDomain,
  type OrgCustomDomainDnsRecord,
  type OrgCustomDomainStatus,
  type OrgDomainSettings,
  type OrgStorefrontCatalogChoice,
} from "@magic-vault/shared";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db, singleStatementDb, type Transaction } from "../db";
import { authProvider } from "../auth";
import { orgCustomDomains, orgProfiles, orgSettings, shopCatalogs } from "../db/schema";
import {
  cloudflareCustomHostnamesConfigured,
  getCloudflareCustomHostname,
} from "./cloudflare-custom-hostnames";
import {
  CLOUDFLARE_FAILED_HOSTNAME_STATUSES,
  CLOUDFLARE_FAILED_SSL_STATUSES,
  ORG_STOREFRONT_HOST_CACHE_MAX_ENTRIES,
  ORG_STOREFRONT_HOST_CACHE_TTL_MS,
  getOrgDomainsRootHostname,
} from "./constants/org-domains";
import { getWebUrl } from "./constants/urls";
import { isFeatureEnabled } from "./feature-flags";
import { isHostedInstance } from "./hosting";
import type {
  CachedOrgPublicSite,
  CachedOrgStorefrontHost,
  CloudflareCustomHostname,
  OrgCustomDomainProviderState,
  OrgCustomDomainRow,
  OrgDomainSite,
  OrgPublicSite,
  OrgStorefront,
} from "./interfaces/org-domains";
import { orgHasFeature } from "./plan-config";
import type { ShortLinkDomainRequest } from "./interfaces/short-link-domains";
import { shortLinkUrlFor } from "./shortener-client";
import { createTtlCache } from "./ttl-cache";

const storefrontHosts = createTtlCache<CachedOrgStorefrontHost>({
  name: "orgDomains.storefrontHosts",
  ttlMs: ORG_STOREFRONT_HOST_CACHE_TTL_MS,
  maxEntries: ORG_STOREFRONT_HOST_CACHE_MAX_ENTRIES,
});

const orgPublicSites = createTtlCache<CachedOrgPublicSite>({
  name: "orgDomains.publicSites",
  ttlMs: ORG_STOREFRONT_HOST_CACHE_TTL_MS,
  maxEntries: ORG_STOREFRONT_HOST_CACHE_MAX_ENTRIES,
});

export function forgetOrgStorefrontHosts(): void {
  storefrontHosts.deleteWhere(() => true);
  orgPublicSites.deleteWhere(() => true);
}

export function orgDomainsConfigured(): boolean {
  return isHostedInstance() && !!getOrgDomainsRootHostname();
}

export function orgCustomDomainsConfigured(): boolean {
  return orgDomainsConfigured() && cloudflareCustomHostnamesConfigured();
}

export function orgSubdomainHostnameOf(
  site: Pick<OrgDomainSite, "subdomain"> | null | undefined,
): string | null {
  const root = getOrgDomainsRootHostname();
  return root && site?.subdomain ? orgSubdomainHostname(site.subdomain, root) : null;
}

export async function isOrgSubdomainUsedByOtherOrg(orgId: string, subdomain: string): Promise<boolean> {
  const [row] = await singleStatementDb
    .select({ id: orgSettings.id })
    .from(orgSettings)
    .where(and(eq(orgSettings.subdomain, subdomain), ne(orgSettings.orgId, orgId)))
    .limit(1);
  return !!row;
}

export async function findOrgDomainSite(
  executor: Transaction | typeof db,
  orgId: string,
): Promise<OrgDomainSite> {
  const [row] = await executor
    .select({ subdomain: orgSettings.subdomain, domainShopCatalogId: orgSettings.domainShopCatalogId })
    .from(orgSettings)
    .where(eq(orgSettings.orgId, orgId))
    .limit(1);
  return { subdomain: row?.subdomain ?? null, domainShopCatalogId: row?.domainShopCatalogId ?? null };
}

export async function saveOrgDomainSite(
  tx: Transaction,
  orgId: string,
  values: Partial<OrgDomainSite>,
): Promise<OrgDomainSite> {
  await tx
    .insert(orgSettings)
    .values({ orgId, ...values })
    .onConflictDoUpdate({ target: [orgSettings.orgId], set: { ...values, updatedAt: new Date() } });
  return findOrgDomainSite(tx, orgId);
}

async function orgSubdomainNameChoices(tx: Transaction, orgId: string): Promise<string[]> {
  const [profile] = await tx
    .select({ handle: orgProfiles.handle })
    .from(orgProfiles)
    .where(eq(orgProfiles.orgId, orgId))
    .limit(1);
  const orgName = (await authProvider.getOrganisationNames([orgId])).get(orgId) ?? "";
  return profile ? [orgName, profile.handle] : [orgName];
}

export async function ensureOrgSubdomain(tx: Transaction, orgId: string): Promise<OrgDomainSite> {
  const site = await findOrgDomainSite(tx, orgId);
  if (site.subdomain || !orgDomainsConfigured()) return site;
  const subdomain = await pickOrgSubdomain(orgId, await orgSubdomainNameChoices(tx, orgId));
  if (!subdomain) return site;
  await tx
    .insert(orgSettings)
    .values({ orgId, subdomain })
    .onConflictDoUpdate({
      target: [orgSettings.orgId],
      set: { subdomain: sql`coalesce(${orgSettings.subdomain}, excluded.subdomain)`, updatedAt: new Date() },
    });
  forgetOrgStorefrontHosts();
  return findOrgDomainSite(tx, orgId);
}

export async function pickOrgSubdomain(
  orgId: string,
  preferredNames: string[],
): Promise<string | null> {
  const base = preferredNames.map(orgSubdomainFromName).find(isValidOrgSubdomain);
  if (!base) return null;
  for (let number = 1; number <= ORG_SUBDOMAIN_MAX_SUFFIX; number += 1) {
    const candidate = numberedOrgSubdomain(base, number);
    if (isValidOrgSubdomain(candidate) && !(await isOrgSubdomainUsedByOtherOrg(orgId, candidate))) {
      return candidate;
    }
  }
  return null;
}

export function orgSubdomainOrigin(hostname: string): string {
  const root = getOrgDomainsRootHostname();
  const webUrl = new URL(getWebUrl());
  if (!root || webUrl.hostname !== root || webUrl.protocol === "https:") return httpsOriginFor(hostname);
  return `${webUrl.protocol}//${hostname}${webUrl.port ? `:${webUrl.port}` : ""}`;
}

export function orgProfilesOrigin(): string | null {
  const root = getOrgDomainsRootHostname();
  return orgDomainsConfigured() && root && root !== orgDomainsAppHostname() ? httpsOriginFor(root) : null;
}

export function isOrgDomainsEnabled(audience: FeatureFlagAudience): boolean {
  return orgDomainsConfigured() && isFeatureEnabled("orgDomains", audience);
}

export function orgDomainsAppHostname(): string {
  return new URL(getWebUrl()).hostname.toLowerCase();
}

export function isCustomDomainAllowed(hostname: string): boolean {
  const root = getOrgDomainsRootHostname();
  if (isHostnameWithinRoot(hostname, orgDomainsAppHostname())) return false;
  return !root || !isHostnameWithinRoot(hostname, root);
}

function customDomainStatusFor(customHostname: CloudflareCustomHostname | null): OrgCustomDomainStatus {
  if (!customHostname) return "failed";
  const sslStatus = customHostname.ssl?.status ?? "";
  if (
    CLOUDFLARE_FAILED_HOSTNAME_STATUSES.includes(customHostname.status) ||
    CLOUDFLARE_FAILED_SSL_STATUSES.includes(sslStatus)
  ) {
    return "failed";
  }
  return customHostname.status === "active" && sslStatus === "active" ? "active" : "pending";
}

function verificationRecordsFor(
  customHostname: CloudflareCustomHostname | null,
  status: OrgCustomDomainStatus,
): OrgCustomDomainDnsRecord[] {
  const ownership = customHostname?.ownership_verification;
  if (status === "active" || ownership?.type !== "txt" || !ownership.name || !ownership.value) {
    return [];
  }
  return [{ type: "TXT", name: ownership.name, value: ownership.value }];
}

export function customDomainProviderState(
  customHostname: CloudflareCustomHostname | null,
): OrgCustomDomainProviderState {
  const status = customDomainStatusFor(customHostname);
  return {
    status,
    verificationRecords: verificationRecordsFor(customHostname, status),
    checkedAt: new Date(),
  };
}

export async function checkCustomDomainProviderState(
  row: OrgCustomDomainRow,
): Promise<OrgCustomDomainProviderState> {
  return customDomainProviderState(await getCloudflareCustomHostname(row.providerId));
}

export function toOrgCustomDomain(
  row: OrgCustomDomainRow,
  subdomainHostname: string | null,
): OrgCustomDomain {
  const isRootDomain = isRootDomainHostname(row.hostname);
  const cnameRecords: OrgCustomDomainDnsRecord[] = subdomainHostname
    ? [
        {
          type: "CNAME",
          name: isRootDomain ? ORG_CUSTOM_DOMAIN_ROOT_RECORD_NAME : row.hostname,
          value: subdomainHostname,
        },
      ]
    : [];
  return {
    guid: row.guid,
    hostname: row.hostname,
    url: httpsOriginFor(row.hostname),
    status: row.status,
    isRootDomain,
    dnsRecords: [...cnameRecords, ...row.verificationRecords],
    checkedAt: row.checkedAt?.toISOString() ?? null,
  };
}

export function loadOrgCustomDomainRows(tx: Transaction, orgId: string): Promise<OrgCustomDomainRow[]> {
  return tx
    .select()
    .from(orgCustomDomains)
    .where(eq(orgCustomDomains.orgId, orgId))
    .orderBy(asc(orgCustomDomains.createdAt), asc(orgCustomDomains.id));
}

function liveDomainShopCatalogs(executor: Transaction | typeof db, orgId: string) {
  return executor
    .select({ id: shopCatalogs.id, guid: shopCatalogs.guid, name: shopCatalogs.name })
    .from(shopCatalogs)
    .where(
      and(
        eq(shopCatalogs.orgId, orgId),
        eq(shopCatalogs.isDeleted, false),
        eq(shopCatalogs.isPublic, true),
      ),
    )
    .orderBy(asc(shopCatalogs.name), asc(shopCatalogs.id));
}

export async function findDomainShopCatalog(
  executor: Transaction | typeof db,
  orgId: string,
  catalogId: number | null,
) {
  if (catalogId === null) return null;
  const catalogs = await liveDomainShopCatalogs(executor, orgId);
  return catalogs.find((catalog) => catalog.id === catalogId) ?? null;
}

export async function findDomainShopCatalogByGuid(tx: Transaction, orgId: string, guid: string) {
  const catalogs = await liveDomainShopCatalogs(tx, orgId);
  return catalogs.find((catalog) => catalog.guid === guid) ?? null;
}

export async function loadOrgDomainSettings(
  tx: Transaction,
  orgId: string,
  site: OrgDomainSite,
  canEdit: boolean,
): Promise<OrgDomainSettings> {
  const customDomainsPlanLocked = !(await orgHasFeature(tx, orgId, "businessTools"));
  const subdomainHostname = orgSubdomainHostnameOf(site);
  const domainRows = await loadOrgCustomDomainRows(tx, orgId);
  const catalogs = await liveDomainShopCatalogs(tx, orgId);
  const storefrontCatalogChoices: OrgStorefrontCatalogChoice[] = catalogs.map(({ guid, name }) => ({
    guid,
    name,
  }));
  return {
    canEdit,
    customDomainsPlanLocked,
    subdomain: site.subdomain,
    subdomainRootHostname: getOrgDomainsRootHostname() ?? "",
    subdomainUrl: subdomainHostname ? orgSubdomainOrigin(subdomainHostname) : null,
    customDomainsAvailable: orgCustomDomainsConfigured(),
    customDomains: domainRows.map((domain) => toOrgCustomDomain(domain, subdomainHostname)),
    maxCustomDomains: ORG_CUSTOM_DOMAINS_MAX,
    storefrontCatalogGuid:
      catalogs.find((catalog) => catalog.id === site.domainShopCatalogId)?.guid ?? null,
    storefrontCatalogChoices,
  };
}

export async function isCustomDomainUsedByOtherOrg(orgId: string, hostname: string): Promise<boolean> {
  const [row] = await db
    .select({ id: orgCustomDomains.id })
    .from(orgCustomDomains)
    .where(and(eq(orgCustomDomains.hostname, hostname), ne(orgCustomDomains.orgId, orgId)))
    .limit(1);
  return !!row;
}

async function findStorefrontSite(
  hostname: string,
  root: string,
): Promise<{ orgId: string; domainShopCatalogId: number | null; isCustomDomain: boolean } | undefined> {
  const subdomain = orgSubdomainLabel(hostname, root);
  if (subdomain) {
    const [row] = await db
      .select({ orgId: orgSettings.orgId, domainShopCatalogId: orgSettings.domainShopCatalogId })
      .from(orgSettings)
      .where(eq(orgSettings.subdomain, subdomain))
      .limit(1);
    return row ? { ...row, isCustomDomain: false } : undefined;
  }
  if (isHostnameWithinRoot(hostname, root)) return undefined;
  const [match] = await db
    .select({ orgId: orgCustomDomains.orgId, domainShopCatalogId: orgSettings.domainShopCatalogId })
    .from(orgCustomDomains)
    .leftJoin(orgSettings, eq(orgSettings.orgId, orgCustomDomains.orgId))
    .where(and(eq(orgCustomDomains.hostname, hostname), eq(orgCustomDomains.status, "active")))
    .limit(1);
  return match ? { ...match, isCustomDomain: true } : undefined;
}

async function findPublishedProfileHandle(orgId: string): Promise<string | null> {
  const [row] = await db
    .select({ handle: orgProfiles.handle })
    .from(orgProfiles)
    .where(and(eq(orgProfiles.orgId, orgId), eq(orgProfiles.isPublished, true)))
    .limit(1);
  return row?.handle ?? null;
}

async function resolveOrgStorefrontUncached(hostname: string): Promise<OrgStorefront | null> {
  const root = getOrgDomainsRootHostname();
  if (!root || !orgDomainsConfigured()) return null;
  const site = await findStorefrontSite(hostname, root);
  if (!site) return null;
  if (!isFeatureEnabled("orgDomains", { orgId: site.orgId, isStaff: false })) return null;
  if (site.isCustomDomain && !(await orgHasFeature(db, site.orgId, "businessTools"))) return null;
  const catalog = await findDomainShopCatalog(db, site.orgId, site.domainShopCatalogId);
  return {
    orgId: site.orgId,
    name: (await authProvider.getOrganisationNames([site.orgId])).get(site.orgId) ?? "",
    handle: await findPublishedProfileHandle(site.orgId),
    shopCatalogGuid: catalog?.guid ?? null,
  };
}

export async function resolveOrgStorefront(host: string): Promise<OrgStorefront | null> {
  const hostname = normalizeHostname(host);
  if (!hostname) return null;
  const cached = storefrontHosts.get(hostname);
  if (cached) return cached.storefront;
  const storefront = await resolveOrgStorefrontUncached(hostname);
  storefrontHosts.set(hostname, { storefront });
  return storefront;
}

export function requestHostname(c: Context): string | null {
  const forwardedHost = c.req.header("X-Forwarded-Host")?.split(",")[0]?.trim();
  const hostname = normalizeHostname(forwardedHost || c.req.header("Host") || "");
  return hostname || null;
}

export async function isOutsideRequestStorefront(c: Context, orgId: string): Promise<boolean> {
  const root = getOrgDomainsRootHostname();
  const hostname = requestHostname(c);
  if (!root || !hostname || !orgDomainsConfigured() || !isOrgStorefrontHostname(hostname, root, orgDomainsAppHostname())) {
    return false;
  }
  const storefront = await resolveOrgStorefront(hostname);
  return !!storefront && storefront.orgId !== orgId;
}

export function orgPublicSiteHostname(
  subdomainHostname: string,
  customDomains: Pick<OrgCustomDomainRow, "hostname" | "status">[],
  allowsCustomDomains: boolean,
): string {
  const customDomain = allowsCustomDomains
    ? customDomains.find((domain) => domain.status === "active")
    : undefined;
  return customDomain?.hostname ?? subdomainHostname;
}

async function loadOrgPublicSiteUncached(tx: Transaction, orgId: string): Promise<OrgPublicSite | null> {
  const site = await findOrgDomainSite(tx, orgId);
  const subdomainHostname = orgSubdomainHostnameOf(site);
  if (!subdomainHostname) return null;
  const customDomains = orgCustomDomainsConfigured() ? await loadOrgCustomDomainRows(tx, orgId) : [];
  const hostname = orgPublicSiteHostname(
    subdomainHostname,
    customDomains,
    customDomains.length > 0 && (await orgHasFeature(tx, orgId, "businessTools")),
  );
  const catalog = await findDomainShopCatalog(tx, orgId, site.domainShopCatalogId);
  return {
    origin: hostname === subdomainHostname ? orgSubdomainOrigin(hostname) : httpsOriginFor(hostname),
    shopCatalogId: catalog?.id ?? null,
  };
}

export async function loadOrgPublicSite(tx: Transaction, orgId: string): Promise<OrgPublicSite | null> {
  if (!orgDomainsConfigured() || !isFeatureEnabled("orgDomains", { orgId, isStaff: false })) {
    return null;
  }
  const cached = orgPublicSites.get(orgId);
  if (cached) return cached.site;
  const site = await loadOrgPublicSiteUncached(tx, orgId);
  orgPublicSites.set(orgId, { site });
  return site;
}

export async function loadOrgPublicOrigin(tx: Transaction, orgId: string): Promise<string | null> {
  return (await loadOrgPublicSite(tx, orgId))?.origin ?? null;
}

export function orgPublicLinkUrl(
  origin: string | null,
  shortCode: string,
  path: string,
  shortDomain?: ShortLinkDomainRequest,
): string | null {
  return shortLinkUrlFor(shortCode, shortDomain) ?? (origin ? `${origin}${path}` : null);
}

export function orgShopCatalogPublicUrl(
  site: OrgPublicSite | null,
  catalogId: number,
  shortCode: string,
  path: string,
  chosenShortDomain: string | null = null,
): string | null {
  const shortUrl = shortLinkUrlFor(shortCode, { use: "catalog", chosenBaseUrl: chosenShortDomain });
  if (shortUrl) return shortUrl;
  if (site && site.shopCatalogId === catalogId) return site.origin;
  return site ? `${site.origin}${path}` : null;
}

export function orgShopCatalogPublicPath(site: OrgPublicSite | null, catalogId: number, path: string): string {
  return site && site.shopCatalogId === catalogId ? "/" : path;
}

export function isOrgSubdomainHostname(hostname: string): boolean {
  const root = getOrgDomainsRootHostname();
  return !!root && orgSubdomainLabel(hostname, root) !== null;
}
