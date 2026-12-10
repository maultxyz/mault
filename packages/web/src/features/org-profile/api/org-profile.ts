import { fetchPublicCards, publicCardsKeys } from "@/features/public-cards/api/public-cards";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import {
  ORG_CUSTOM_DOMAINS_API_PATH,
  ORG_DOMAINS_API_PATH,
  ORG_DOMAIN_SETTINGS_QUERY_KEY,
  ORG_STOREFRONT_CATALOG_API_PATH,
  ORG_SUBDOMAIN_API_PATH,
} from "@/lib/constants/org-domains";
import { ORG_PROFILE_SETTINGS_QUERY_KEY } from "@/lib/constants/org-profile";
import { PUBLIC_CARDS_SOURCE_PATHS } from "@/lib/constants/public-cards";
import type { PublicCardsSource } from "@/lib/interfaces/public-cards";
import {
  ORG_PROFILE_HANDLE_PARAM,
  type OrgCustomDomainResult,
  type OrgDomainSettingsResult,
  type OrgProfileInput,
  type OrgProfileSaveResult,
  type OrgProfileSettings,
  type PublicOrgProfileInfo,
  type Result,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const orgProfileKeys = {
  settings: (orgId: string | undefined) => [ORG_PROFILE_SETTINGS_QUERY_KEY, orgId] as const,
  domains: (orgId: string | undefined) => [ORG_DOMAIN_SETTINGS_QUERY_KEY, orgId] as const,
};

export const orgDomainSettingsQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: orgProfileKeys.domains(orgId),
    queryFn: async ({ signal }) => {
      const result = await apiGet<OrgDomainSettingsResult>(ORG_DOMAINS_API_PATH, { signal });
      if (!result.success) throw new Error(result.message);
      return result.data ?? null;
    },
    enabled: !!orgId,
  });

export const orgProfileSettingsQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: orgProfileKeys.settings(orgId),
    queryFn: async ({ signal }) => {
      const result = await apiGet<Result<OrgProfileSettings>>("/api/org-profile", { signal });
      if (!result.success || !result.data) throw new Error(result.message);
      return result.data;
    },
    enabled: !!orgId,
  });

export function saveOrgProfile(input: OrgProfileInput): Promise<OrgProfileSaveResult> {
  return apiPut<OrgProfileSaveResult>("/api/org-profile", input);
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
  return apiPost<OrgCustomDomainResult>(`${ORG_CUSTOM_DOMAINS_API_PATH}/${guid}/check`, {});
}

export function removeOrgCustomDomain(guid: string): Promise<OrgCustomDomainResult> {
  return apiDelete<OrgCustomDomainResult>(`${ORG_CUSTOM_DOMAINS_API_PATH}/${guid}`);
}

export function orgProfileSource(handle: string): PublicCardsSource {
  return {
    basePath: PUBLIC_CARDS_SOURCE_PATHS.profile,
    linkParams: { [ORG_PROFILE_HANDLE_PARAM]: handle },
  };
}

export const publicOrgProfileQueryOptions = (source: PublicCardsSource) =>
  queryOptions({
    queryKey: publicCardsKeys.info(source),
    queryFn: () =>
      fetchPublicCards<PublicOrgProfileInfo>(
        source.basePath,
        "",
        new URLSearchParams(source.linkParams),
      ),
    retry: false,
  });
