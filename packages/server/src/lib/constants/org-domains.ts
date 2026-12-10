export const CLOUDFLARE_API_ROOT = "https://api.cloudflare.com/client/v4";
export const CLOUDFLARE_REQUEST_TIMEOUT_MS = 10_000;
export const CLOUDFLARE_DUPLICATE_CUSTOM_HOSTNAME_ERROR_CODES: readonly number[] = [1406];
export const CLOUDFLARE_FAILED_HOSTNAME_STATUSES: readonly string[] = ["blocked", "moved", "deleted"];
export const CLOUDFLARE_FAILED_SSL_STATUSES: readonly string[] = [
  "validation_timed_out",
  "issuance_timed_out",
  "deployment_timed_out",
  "deletion_timed_out",
  "deleted",
  "expired",
];

export const ORG_STOREFRONT_HOST_CACHE_TTL_MS = 30_000;
export const ORG_STOREFRONT_HOST_CACHE_MAX_ENTRIES = 2_000;
export const ORG_STOREFRONT_RATE_LIMIT_KEY_PREFIX = "storefront:";

export const ORG_CUSTOM_DOMAIN_FORBIDDEN_MESSAGE = "Only organization owners and admins can change domains.";
export const ORG_CUSTOM_DOMAIN_UNAVAILABLE_MESSAGE = "Custom domains aren't available here. Publish your profile page first.";
export const ORG_CUSTOM_DOMAIN_PLAN_LOCKED_MESSAGE = "Custom domains are part of the Business plan.";
export const ORG_CUSTOM_DOMAIN_INVALID_MESSAGE = "Enter a domain you own, like shop.example.com.";
export const ORG_CUSTOM_DOMAIN_TAKEN_MESSAGE = "That domain is already connected to another organization.";
export const ORG_SUBDOMAIN_INVALID_MESSAGE = "Use 3 to 63 lowercase letters, numbers and dashes.";
export const ORG_SUBDOMAIN_TAKEN_MESSAGE = "That subdomain is already taken.";
export const ORG_CUSTOM_DOMAIN_LIMIT_REACHED_MESSAGE = "Remove a domain before adding another.";
export const ORG_CUSTOM_DOMAIN_PROVIDER_FAILED_MESSAGE = "The domain couldn't be set up. Try again in a moment.";

export function getOrgDomainsRootHostname(): string | null {
  return process.env.ORG_DOMAINS_ROOT_HOSTNAME?.trim().toLowerCase() || null;
}

export function getCloudflareApiToken(): string | null {
  return process.env.CLOUDFLARE_API_TOKEN?.trim() || null;
}

export function getCloudflareZoneId(): string | null {
  return process.env.CLOUDFLARE_ZONE_ID?.trim() || null;
}
