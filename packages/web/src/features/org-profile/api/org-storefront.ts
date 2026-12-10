import { fetchPublicCards } from "@/features/public-cards/api/public-cards";
import { ORG_STOREFRONT_QUERY_KEY } from "@/lib/constants/org-domains";
import {
  ORG_STOREFRONT_HOST_PARAM,
  type OrgStorefrontHost,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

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
