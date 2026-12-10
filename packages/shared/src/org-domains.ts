import {
  ORG_SUBDOMAIN_MAX_LENGTH,
  ORG_SUBDOMAIN_MIN_LENGTH,
  ORG_SUBDOMAIN_PATTERN,
  ORG_CUSTOM_DOMAIN_LABEL_PATTERN,
  ORG_CUSTOM_DOMAIN_TOP_LEVEL_LABEL_PATTERN,
  RESERVED_ORG_SUBDOMAINS,
} from "./constants/org-domains.constant";

const reservedOrgSubdomains: readonly string[] = RESERVED_ORG_SUBDOMAINS;

export function normalizeHostname(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .replace(/\.+$/, "");
}

export function isValidCustomDomainHostname(hostname: string): boolean {
  const labels = hostname.split(".");
  if (labels.length < 2) return false;
  if (!labels.every((label) => ORG_CUSTOM_DOMAIN_LABEL_PATTERN.test(label))) return false;
  return ORG_CUSTOM_DOMAIN_TOP_LEVEL_LABEL_PATTERN.test(labels[labels.length - 1]);
}

export function isRootDomainHostname(hostname: string): boolean {
  return hostname.split(".").length === 2;
}

export function isHostnameWithinRoot(hostname: string, rootHostname: string): boolean {
  return hostname === rootHostname || hostname.endsWith(`.${rootHostname}`);
}

export function isValidOrgSubdomain(label: string): boolean {
  return (
    label.length >= ORG_SUBDOMAIN_MIN_LENGTH &&
    label.length <= ORG_SUBDOMAIN_MAX_LENGTH &&
    ORG_SUBDOMAIN_PATTERN.test(label) &&
    !reservedOrgSubdomains.includes(label)
  );
}

export function normalizeOrgSubdomain(input: string): string {
  return input.trim().toLowerCase();
}

export function orgSubdomainFromName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, ORG_SUBDOMAIN_MAX_LENGTH)
    .replace(/-+$/, "");
}

export function numberedOrgSubdomain(base: string, number: number): string {
  if (number <= 1) return base;
  const suffix = `-${number}`;
  return `${base.slice(0, ORG_SUBDOMAIN_MAX_LENGTH - suffix.length).replace(/-+$/, "")}${suffix}`;
}

export function orgSubdomainHostname(subdomain: string, rootHostname: string): string | null {
  return isValidOrgSubdomain(subdomain) ? `${subdomain}.${rootHostname}` : null;
}

export function orgSubdomainLabel(hostname: string, rootHostname: string): string | null {
  const suffix = `.${rootHostname}`;
  if (!hostname.endsWith(suffix)) return null;
  const label = hostname.slice(0, -suffix.length);
  return isValidOrgSubdomain(label) ? label : null;
}

export function isOrgStorefrontHostname(
  hostname: string,
  rootHostname: string,
  appHostname: string,
): boolean {
  const normalized = normalizeHostname(hostname);
  if (!normalized || normalized === "localhost" || /^[0-9.]+$|^\[/.test(normalized)) return false;
  if (isHostnameWithinRoot(normalized, appHostname)) {
    return appHostname === rootHostname && orgSubdomainLabel(normalized, rootHostname) !== null;
  }
  if (isHostnameWithinRoot(normalized, rootHostname)) {
    return orgSubdomainLabel(normalized, rootHostname) !== null;
  }
  return true;
}

export function httpsOriginFor(hostname: string): string {
  return `https://${hostname}`;
}
