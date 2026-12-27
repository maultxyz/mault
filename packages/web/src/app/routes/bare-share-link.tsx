import { SHARE_LINK_PAGE_BY_KIND } from "@/app/public-link-routes";
import { RouteLoadingFallback } from "@/components/route-loading-fallback";
import { publicShareLinkQueryOptions } from "@/features/share-links/api/public-share-link-credentials";
import type { BareShareLinkPageProps } from "@/lib/interfaces/share-links";
import { publicQueryClient } from "@/lib/query-client";
import { SHARE_LINK_TOKEN_PARAM, shareLinkKindOfToken } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

export function BareShareLinkPage({ linkGuid }: BareShareLinkPageProps) {
  const [searchParams] = useSearchParams();
  const token = searchParams.get(SHARE_LINK_TOKEN_PARAM);
  const { data, isLoading } = useQuery(
    { ...publicShareLinkQueryOptions(linkGuid), enabled: !token },
    publicQueryClient,
  );
  if (isLoading) return <RouteLoadingFallback />;
  const kind = token ? shareLinkKindOfToken(token) : data?.kind;
  const SharePage = SHARE_LINK_PAGE_BY_KIND[kind ?? "collection"];
  return <SharePage subjectParam={linkGuid} />;
}
