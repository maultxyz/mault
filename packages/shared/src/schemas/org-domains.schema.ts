import { z } from "zod";
import { ORG_CUSTOM_DOMAIN_MAX_LENGTH } from "../constants/org-domains.constant";
import { formValidationMessage } from "../form-validation";
import {
  isValidCustomDomainHostname,
  isValidOrgSubdomain,
  normalizeHostname,
  normalizeOrgSubdomain,
} from "../org-domains";

export const orgCustomDomainFormSchema = z.object({
  hostname: z
    .string()
    .transform(normalizeHostname)
    .refine((hostname) => hostname.length > 0, formValidationMessage("customDomainRequired"))
    .refine(
      (hostname) =>
        hostname.length <= ORG_CUSTOM_DOMAIN_MAX_LENGTH && isValidCustomDomainHostname(hostname),
      formValidationMessage("customDomainInvalid"),
    ),
});

export const orgSubdomainFormSchema = z.object({
  subdomain: z
    .string()
    .transform(normalizeOrgSubdomain)
    .refine(isValidOrgSubdomain, formValidationMessage("subdomainInvalid")),
});

export const orgStorefrontCatalogFormSchema = z.object({
  shopCatalogGuid: z
    .string()
    .refine((guid) => guid === "" || z.string().uuid().safeParse(guid).success)
    .transform((guid) => (guid === "" ? null : guid.toLowerCase())),
});
