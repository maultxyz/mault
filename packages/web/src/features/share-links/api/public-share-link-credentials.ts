import { fetchPublicCards, isPublicCardsUnavailableError } from "@/features/public-cards/api/public-cards";
import { PUBLIC_SHARE_LINK_QUERY_KEY } from "@/lib/constants/share-links";
import type { PublicShareLinkCredentialsState } from "@/lib/interfaces/share-links";
import {
  SHARE_LINK_TOKEN_PARAM,
  type PublicShareLinkTarget,
} from "@magic-vault/shared";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

export const publicShareLinkQueryOptions = (linkGuid: string) =>
  queryOptions({
    queryKey: [PUBLIC_SHARE_LINK_QUERY_KEY, linkGuid] as const,
    queryFn: () =>
      fetchPublicCards<PublicShareLinkTarget>("share-link", "", new URLSearchParams({ guid: linkGuid })),
    retry: false,
  });

export function usePublicShareLinkCredentials(
  kind: PublicShareLinkTarget["kind"],
  guidParam: string | undefined,
): PublicShareLinkCredentialsState {
  const [searchParams] = useSearchParams();
  const token = searchParams.get(SHARE_LINK_TOKEN_PARAM);
  const publicLinkGuid = guidParam && !token ? guidParam : null;
  const { data, error, isPending, refetch } = useQuery({
    ...publicShareLinkQueryOptions(publicLinkGuid ?? ""),
    enabled: !!publicLinkGuid,
  });
  const retry = () => void refetch();

  if (!guidParam) return { status: "invalid", retry };
  if (token) return { status: "ready", subjectGuid: guidParam, token, retry };
  if (isPending) return { status: "checking", retry };
  if (error) return { status: isPublicCardsUnavailableError(error) ? "failed" : "invalid", retry };
  if (!data || data.kind !== kind) return { status: "invalid", retry };
  return { status: "ready", subjectGuid: data.subjectGuid, token: data.token, retry };
}
