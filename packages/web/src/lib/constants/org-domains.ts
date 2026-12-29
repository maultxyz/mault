import {
  isOrgStorefrontHostname,
  orgSubdomainLabel,
  type OrgCustomDomainErrorCode,
  type OrgCustomDomainStatus,
} from "@magic-vault/shared";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { SERVED_FROM_PI_BUNDLE } from "@/lib/constants/pi-bundle";
import { runtimeEnv } from "@/lib/runtime-env";

export const ORG_DOMAINS_ROOT_HOSTNAME = runtimeEnv("VITE_ORG_DOMAINS_ROOT_HOSTNAME")?.toLowerCase() || null;

export const ORG_DOMAINS_APP_HOSTNAME =
  runtimeEnv("VITE_ORG_DOMAINS_APP_HOSTNAME")?.toLowerCase() || ORG_DOMAINS_ROOT_HOSTNAME;

export const IS_ORG_STOREFRONT_HOST =
  typeof window !== "undefined" &&
  IS_HOSTED_INSTANCE &&
  !SERVED_FROM_PI_BUNDLE &&
  !!ORG_DOMAINS_ROOT_HOSTNAME &&
  !!ORG_DOMAINS_APP_HOSTNAME &&
  isOrgStorefrontHostname(window.location.hostname, ORG_DOMAINS_ROOT_HOSTNAME, ORG_DOMAINS_APP_HOSTNAME);

export const IS_ORG_SUBDOMAIN_HOST =
  IS_ORG_STOREFRONT_HOST &&
  !!ORG_DOMAINS_ROOT_HOSTNAME &&
  orgSubdomainLabel(window.location.hostname, ORG_DOMAINS_ROOT_HOSTNAME) !== null;

export const ORG_DOMAINS_APP_ORIGIN =
  ORG_DOMAINS_APP_HOSTNAME && typeof window !== "undefined"
    ? `${window.location.protocol}//${ORG_DOMAINS_APP_HOSTNAME}${window.location.port ? `:${window.location.port}` : ""}`
    : null;

const HAS_ORG_PROFILES_HOST =
  IS_HOSTED_INSTANCE &&
  !SERVED_FROM_PI_BUNDLE &&
  !!ORG_DOMAINS_ROOT_HOSTNAME &&
  ORG_DOMAINS_ROOT_HOSTNAME !== ORG_DOMAINS_APP_HOSTNAME;

export const ORG_PROFILES_ORIGIN = HAS_ORG_PROFILES_HOST
  ? `https://${ORG_DOMAINS_ROOT_HOSTNAME}`
  : ORG_DOMAINS_APP_ORIGIN;

export const IS_ORG_PROFILES_HOST =
  HAS_ORG_PROFILES_HOST && typeof window !== "undefined" && window.location.hostname === ORG_DOMAINS_ROOT_HOSTNAME;

export const OPENS_PROFILES_ON_OTHER_HOST = HAS_ORG_PROFILES_HOST && !IS_ORG_PROFILES_HOST;

export const ORG_STOREFRONT_QUERY_KEY = "org-storefront";
export const ORG_DOMAINS_API_PATH = "/api/org-domains";
export const ORG_CUSTOM_DOMAINS_API_PATH = `${ORG_DOMAINS_API_PATH}/custom-domains`;
export const ORG_DOMAIN_SETTINGS_QUERY_KEY = "org-domain-settings";
export const ORG_STOREFRONT_CATALOG_API_PATH = `${ORG_DOMAINS_API_PATH}/storefront-catalog`;
export const ORG_STOREFRONT_CATALOG_PROFILE_VALUE = "profile";
export const ORG_SUBDOMAIN_API_PATH = `${ORG_DOMAINS_API_PATH}/subdomain`;

export const ORG_CUSTOM_DOMAIN_ERROR_TEXT_KEYS: Record<OrgCustomDomainErrorCode, string> = {
  forbidden: "domains.errors.forbidden",
  unavailable: "domains.errors.unavailable",
  planLocked: "domains.errors.planLocked",
  invalid: "domains.errors.invalid",
  taken: "domains.errors.taken",
  limitReached: "domains.errors.limitReached",
  providerFailed: "domains.errors.providerFailed",
};

export const ORG_CUSTOM_DOMAIN_STATUS_TEXT_KEYS: Record<OrgCustomDomainStatus, string> = {
  pending: "domains.custom.status.pending",
  active: "domains.custom.status.active",
  failed: "domains.custom.status.failed",
};

export const ORG_CUSTOM_DOMAIN_STATUS_NOTE_KEYS: Record<OrgCustomDomainStatus, string> = {
  pending: "domains.custom.statusNote.pending",
  active: "domains.custom.statusNote.active",
  failed: "domains.custom.statusNote.failed",
};

export const ORG_CUSTOM_DOMAIN_STATUS_BADGE_VARIANTS = {
  pending: "warning",
  active: "success",
  failed: "destructive",
} as const satisfies Record<OrgCustomDomainStatus, string>;
