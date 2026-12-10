export const ORG_STOREFRONT_HOST_PARAM = "host";
export const ORG_STOREFRONT_HOST_HEADER = "X-Mault-Storefront-Host";
export const ORG_CUSTOM_DOMAIN_MAX_LENGTH = 253;
export const ORG_CUSTOM_DOMAINS_MAX = 2;
export const ORG_CUSTOM_DOMAIN_ROOT_RECORD_NAME = "@";
export const ORG_SUBDOMAIN_MIN_LENGTH = 3;
export const ORG_SUBDOMAIN_MAX_LENGTH = 63;
export const ORG_SUBDOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
export const ORG_SUBDOMAIN_MAX_SUFFIX = 50;
export const ORG_CUSTOM_DOMAIN_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
export const ORG_CUSTOM_DOMAIN_TOP_LEVEL_LABEL_PATTERN = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;
export const ORG_CUSTOM_DOMAIN_STATUSES = ["pending", "active", "failed"] as const;
export const ORG_CUSTOM_DOMAIN_ERROR_CODES = [
  "forbidden",
  "unavailable",
  "planLocked",
  "invalid",
  "taken",
  "limitReached",
  "providerFailed",
] as const;

export const RESERVED_ORG_SUBDOMAINS = [
  "www",
  "domains",
  "api",
  "app",
  "docs",
  "dev",
  "staging",
  "status",
  "mail",
  "s",
] as const;
