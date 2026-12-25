import { useOrg } from "@/features/companies/api/use-organization";
import { SHARE_LINKS_QUERY_KEY } from "@/lib/constants/share-links";
import { toast } from "@/lib/toast";
import type { OrgShareLink, ShareLinkUpdateRequest } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  revokeShareLink,
  shareLinksQueryOptions,
  tradeShareLinksQueryOptions,
  updateShareLink,
} from "./share-links";

function useRevokeShareLink() {
  const { t } = useTranslation("share-links");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (guid: string) => {
      const result = await revokeShareLink(guid).catch(() => null);
      if (!result?.success) throw new Error(t("revokeFailed"));
    },
    onSuccess: () => toast.success(t("revoked")),
    onError: (error) => toast.error(error.message),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: SHARE_LINKS_QUERY_KEY }),
  });
}

export function useUpdateShareLink() {
  const { t } = useTranslation("share-links");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ guid, settings }: { guid: string; settings: ShareLinkUpdateRequest }) => {
      const result = await updateShareLink(guid, settings).catch(() => null);
      if (!result?.success) throw new Error(t("updateFailed"));
    },
    onSuccess: () => toast.success(t("updated")),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: SHARE_LINKS_QUERY_KEY }),
  });
}

export function useTradeShareLinks(isEnabled: boolean) {
  const { activeOrg } = useOrg();
  const { data, isLoading, isError, refetch } = useQuery({
    ...tradeShareLinksQueryOptions(activeOrg?.id),
    enabled: isEnabled && !!activeOrg?.id,
  });
  const revoke = useRevokeShareLink();
  return { links: data ?? [], isLoading, isError, retry: () => void refetch(), revoke };
}

export function useShareLinks(subjectGuid: string) {
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(
    shareLinksQueryOptions(activeOrg?.id, subjectGuid),
  );

  const revoke = useRevokeShareLink();

  const addCreatedLink = (link: OrgShareLink) => {
    queryClient.setQueryData(
      shareLinksQueryOptions(activeOrg?.id, subjectGuid).queryKey,
      (current: OrgShareLink[] | undefined) => [link, ...(current ?? [])],
    );
    void queryClient.invalidateQueries({ queryKey: SHARE_LINKS_QUERY_KEY });
  };

  return {
    links: data ?? [],
    isLoading,
    isError,
    retry: () => void refetch(),
    revoke,
    addCreatedLink,
  };
}
