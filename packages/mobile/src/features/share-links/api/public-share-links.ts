import {
  PUBLIC_SHARE_LINK_RESOLVE_API_PATH,
  type PublicShareLinkTarget,
  type Result,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";
import { API_BASE } from "@/lib/constants/config";
import { PUBLIC_SHARE_LINK_QUERY_KEY } from "@/lib/constants/share-links";

async function resolvePublicShareLink(linkGuid: string): Promise<PublicShareLinkTarget | null> {
  const query = new URLSearchParams({ guid: linkGuid }).toString();
  const response = await fetch(`${API_BASE}${PUBLIC_SHARE_LINK_RESOLVE_API_PATH}?${query}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API error: ${response.status}`);
  const result = (await response.json()) as Result<PublicShareLinkTarget>;
  return result.data ?? null;
}

export const publicShareLinkQueryOptions = (linkGuid: string) =>
  queryOptions({
    queryKey: [PUBLIC_SHARE_LINK_QUERY_KEY, linkGuid] as const,
    queryFn: () => resolvePublicShareLink(linkGuid),
    enabled: !!linkGuid,
    retry: false,
    staleTime: 0,
  });
