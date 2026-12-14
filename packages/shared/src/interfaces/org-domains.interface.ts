import type { z } from "zod";
import type {
  ORG_CUSTOM_DOMAIN_ERROR_CODES,
  ORG_CUSTOM_DOMAIN_STATUSES,
} from "../constants/org-domains.constant";
import type { orgCustomDomainFormSchema } from "../schemas/org-domains.schema";
import type { Result } from "./result.interface";

export type OrgCustomDomainStatus = (typeof ORG_CUSTOM_DOMAIN_STATUSES)[number];

export type OrgCustomDomainErrorCode = (typeof ORG_CUSTOM_DOMAIN_ERROR_CODES)[number];

export type OrgCustomDomainFormValues = z.input<typeof orgCustomDomainFormSchema>;

export interface OrgCustomDomainDnsRecord {
  type: "CNAME" | "TXT";
  name: string;
  value: string;
}

export interface OrgCustomDomain {
  guid: string;
  hostname: string;
  url: string;
  status: OrgCustomDomainStatus;
  isRootDomain: boolean;
  dnsRecords: OrgCustomDomainDnsRecord[];
  checkedAt: string | null;
}

export interface OrgStorefrontCatalogChoice {
  guid: string;
  name: string;
}

export interface OrgSubdomainFormValues {
  subdomain: string;
}

export interface OrgStorefrontCatalogFormValues {
  shopCatalogGuid: string;
}

export interface OrgDomainSettings {
  canEdit: boolean;
  customDomainsPlanLocked: boolean;
  subdomain: string | null;
  subdomainRootHostname: string;
  subdomainUrl: string | null;
  customDomainsAvailable: boolean;
  customDomains: OrgCustomDomain[];
  maxCustomDomains: number;
  storefrontCatalogGuid: string | null;
  storefrontCatalogChoices: OrgStorefrontCatalogChoice[];
}

export type OrgDomainSettingsResult = Result<OrgDomainSettings | null>;

export interface OrgCustomDomainResult extends Result<OrgDomainSettings> {
  errorCode?: OrgCustomDomainErrorCode;
}

export interface OrgStorefrontHost {
  name: string;
  handle: string | null;
  shopCatalogGuid: string | null;
  supportsSignIn?: boolean;
}
