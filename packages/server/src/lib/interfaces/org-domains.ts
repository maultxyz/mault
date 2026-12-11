import type { OrgCustomDomainDnsRecord, OrgCustomDomainStatus } from "@magic-vault/shared";
import type { orgCustomDomains } from "../../db/schema";

export interface CloudflareCustomHostname {
  id: string;
  hostname: string;
  status: string;
  ssl?: { status?: string } | null;
  ownership_verification?: { type?: string; name?: string; value?: string } | null;
}

export interface CloudflareApiResponse<T> {
  success: boolean;
  errors?: { code: number; message: string }[];
  result: T | null;
}

export type CloudflareCustomHostnameCreation =
  | { kind: "created"; customHostname: CloudflareCustomHostname }
  | { kind: "taken" };

export type OrgCustomDomainRow = typeof orgCustomDomains.$inferSelect;

export interface OrgCustomDomainProviderState {
  status: OrgCustomDomainStatus;
  verificationRecords: OrgCustomDomainDnsRecord[];
  checkedAt: Date;
}

export interface OrgStorefront {
  orgId: string;
  name: string;
  handle: string | null;
  shopCatalogGuid: string | null;
}

export interface OrgDomainSite {
  subdomain: string | null;
  domainShopCatalogId: number | null;
}

export interface OrgPublicSite {
  origin: string;
  shopCatalogId: number | null;
}

export interface CachedOrgStorefrontHost {
  storefront: OrgStorefront | null;
}

export interface CachedOrgPublicSite {
  site: OrgPublicSite | null;
}
