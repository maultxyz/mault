import type { OrgCustomDomainStatus } from "@magic-vault/shared";
import type { StatusTone } from "@/lib/interfaces/theme";

export const ORG_PROFILE_QUERY_KEY = "org-profile";
export const ORG_PROFILE_API_PATH = "/api/org-profile";
export const ORG_DOMAINS_API_PATH = "/api/org-domains";
export const ORG_CUSTOM_DOMAINS_API_PATH = `${ORG_DOMAINS_API_PATH}/custom-domains`;
export const ORG_DOMAIN_SETTINGS_QUERY_KEY = "org-domain-settings";
export const ORG_STOREFRONT_CATALOG_API_PATH = `${ORG_DOMAINS_API_PATH}/storefront-catalog`;
export const ORG_STOREFRONT_CATALOG_PROFILE_VALUE = "profile";
export const ORG_SUBDOMAIN_API_PATH = `${ORG_DOMAINS_API_PATH}/subdomain`;
export const ORG_CUSTOM_DOMAIN_STATUS_PILL_TONES = {
  pending: "warning",
  active: "success",
  failed: "destructive",
} as const satisfies Record<OrgCustomDomainStatus, StatusTone>;
export const ORG_PROFILE_HANDLE_PREFIX = "@";
export const ORG_PROFILE_SHOWCASE_THUMBNAIL_WIDTH = 40;
export const ORG_PROFILE_SHOWCASE_PICKER_PATH = "/settings/profile-showcase";
