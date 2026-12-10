import { queryOptions } from "@tanstack/react-query";
import type {
  OrgCustomDomainResult,
  OrgDomainSettingsResult,
  OrgProfileInput,
  OrgProfileSaveResult,
  OrgProfileSettings,
  Result,
} from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import {
  ORG_CUSTOM_DOMAINS_API_PATH,
  ORG_DOMAINS_API_PATH,
  ORG_DOMAIN_SETTINGS_QUERY_KEY,
  ORG_STOREFRONT_CATALOG_API_PATH,
  ORG_SUBDOMAIN_API_PATH,
  ORG_PROFILE_API_PATH,
  ORG_PROFILE_QUERY_KEY,
} from "@/lib/constants/org-profile";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export const orgProfileQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: [ORG_PROFILE_QUERY_KEY, orgId] as const,
    queryFn: () => unwrap(apiGet<Result<OrgProfileSettings>>(ORG_PROFILE_API_PATH)),
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });

export const orgDomainSettingsQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: [ORG_DOMAIN_SETTINGS_QUERY_KEY, orgId] as const,
    queryFn: async () => (await apiGet<OrgDomainSettingsResult>(ORG_DOMAINS_API_PATH)).data ?? null,
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });

export function saveOrgProfile(input: OrgProfileInput): Promise<OrgProfileSaveResult> {
  return apiPut<OrgProfileSaveResult>(ORG_PROFILE_API_PATH, input);
}

export function saveOrgSubdomain(subdomain: string): Promise<OrgCustomDomainResult> {
  return apiPut<OrgCustomDomainResult>(ORG_SUBDOMAIN_API_PATH, { subdomain });
}

export function saveOrgStorefrontCatalog(shopCatalogGuid: string | null): Promise<OrgCustomDomainResult> {
  return apiPut<OrgCustomDomainResult>(ORG_STOREFRONT_CATALOG_API_PATH, { shopCatalogGuid: shopCatalogGuid ?? "" });
}

export function addOrgCustomDomain(hostname: string): Promise<OrgCustomDomainResult> {
  return apiPost<OrgCustomDomainResult>(ORG_CUSTOM_DOMAINS_API_PATH, { hostname });
}

export function checkOrgCustomDomain(guid: string): Promise<OrgCustomDomainResult> {
  return apiPost<OrgCustomDomainResult>(`${ORG_CUSTOM_DOMAINS_API_PATH}/${guid}/check`);
}

export function removeOrgCustomDomain(guid: string): Promise<OrgCustomDomainResult> {
  return apiDelete<OrgCustomDomainResult>(`${ORG_CUSTOM_DOMAINS_API_PATH}/${guid}`);
}
