import type { ShareLinkPurpose } from "./interfaces/monitor-links.interface";
import type { ShortLinkDomainUse } from "./interfaces/short-link-domains.interface";

export function parseShortLinkBaseUrls(commaSeparatedDomains: string | null | undefined): string[] {
  const baseUrls = (commaSeparatedDomains ?? "")
    .split(",")
    .map((domain) => domain.trim().replace(/\/+$/, ""))
    .filter((domain) => domain !== "")
    .map((domain) => (/^https?:\/\//i.test(domain) ? domain : `https://${domain}`));
  return [...new Set(baseUrls)];
}

export function shortLinkDomainName(shortLinkBaseUrl: string): string {
  return shortLinkBaseUrl.replace(/^https?:\/\//i, "");
}

export function shortLinkDomainUseOf(purpose: ShareLinkPurpose): ShortLinkDomainUse {
  return purpose === "trade" ? "trade" : "share";
}

export function resolveShortLinkBaseUrl(
  shortLinkBaseUrls: readonly string[],
  ...preferredBaseUrls: (string | null | undefined)[]
): string | null {
  const preferred = preferredBaseUrls.find(
    (baseUrl) => !!baseUrl && shortLinkBaseUrls.includes(baseUrl),
  );
  return preferred ?? shortLinkBaseUrls[0] ?? null;
}
