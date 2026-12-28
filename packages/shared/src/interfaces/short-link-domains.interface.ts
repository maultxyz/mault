import type { SHORT_LINK_DOMAIN_USES } from "../constants/short-link-domains.constant";

export type ShortLinkDomainUse = (typeof SHORT_LINK_DOMAIN_USES)[number];

export type ShortLinkDomainChoices = Record<ShortLinkDomainUse, string | null>;

export interface BillingShortLinkDomains {
  baseUrls: string[];
  defaults: Record<ShortLinkDomainUse, string>;
}
