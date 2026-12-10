import { fetchPublicCards } from "@/features/public-cards/api/public-cards";
import {
  ORG_STOREFRONT_QUERY_KEY,
  ORG_STOREFRONT_SHORT_LINK_QUERY_KEY,
} from "@/lib/constants/org-domains";
import {
  ORG_STOREFRONT_HOST_PARAM,
  type OrgStorefrontHost,
  type ShortLinkTarget,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const shortLinkTargetQueryOptions = (shortCode: string) =>
  queryOptions({
    queryKey: [ORG_STOREFRONT_SHORT_LINK_QUERY_KEY, shortCode] as const,
    queryFn: () =>
      fetchPublicCards<ShortLinkTarget>("short-link", "", new URLSearchParams({ code: shortCode })),
    retry: false,
  });

export const orgStorefrontQueryOptions = (hostname: string) =>
  queryOptions({
    queryKey: [ORG_STOREFRONT_QUERY_KEY, hostname] as const,
    queryFn: () =>
      fetchPublicCards<OrgStorefrontHost>(
        "org-storefront",
        "",
        new URLSearchParams({ [ORG_STOREFRONT_HOST_PARAM]: hostname }),
      ),
    retry: false,
  });
