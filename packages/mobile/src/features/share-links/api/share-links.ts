import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { buildShareLinkDisplayUrl, buildShareLinkUrl, type OrgShareLink, type Result, type ShareableLink, type ShareLinkUpdateRequest } from "@magic-vault/shared";
import { apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import { WEB_URL } from "@/lib/constants/config";
import { SHARE_LINK_SUBJECT_GUID_PARAM, SHARE_LINKS_QUERY_KEY } from "@/lib/constants/share-links";

export const shareLinksQueryOptions = (orgId: string | null, subjectGuid: string | null) =>
  queryOptions({
    queryKey: [SHARE_LINKS_QUERY_KEY, orgId, subjectGuid] as const,
    queryFn: () =>
      unwrap(
        apiGet<Result<OrgShareLink[]>>(
          `/api/share-links?${SHARE_LINK_SUBJECT_GUID_PARAM}=${encodeURIComponent(subjectGuid ?? "")}`,
        ),
      ),
    enabled: !!orgId && !!subjectGuid,
  });

export const tradeShareLinksQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: [SHARE_LINKS_QUERY_KEY, orgId, "trade"] as const,
    queryFn: () => unwrap(apiGet<Result<OrgShareLink[]>>("/api/share-links/trade")),
    enabled: !!orgId && isEnabled,
  });

export const collectionShareLinksQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: [SHARE_LINKS_QUERY_KEY, orgId, "collections"] as const,
    queryFn: () => unwrap(apiGet<Result<OrgShareLink[]>>("/api/share-links/collections")),
    enabled: !!orgId && isEnabled,
  });

export function revokeShareLink(linkGuid: string): Promise<unknown> {
  return unwrap(apiPost<Result<unknown>>(`/api/share-links/${linkGuid}/revoke`));
}

export function updateShareLink(linkGuid: string, settings: ShareLinkUpdateRequest): Promise<unknown> {
  return unwrap(apiPut<Result<unknown>>(`/api/share-links/${linkGuid}`, settings));
}

export function invalidateShareLinks(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: [SHARE_LINKS_QUERY_KEY] });
}

export function orgShareLinkUrl(link: ShareableLink): string {
  return buildShareLinkUrl(WEB_URL, link);
}

export function orgShareLinkDisplayUrl(link: ShareableLink): string | null {
  return buildShareLinkDisplayUrl(WEB_URL, link);
}
