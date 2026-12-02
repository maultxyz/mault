import { apiDelete, apiGet } from "@/lib/api/client";
import { CARD_RESERVATIONS_QUERY_KEY } from "@/lib/constants/card-reservations";
import { BLOCKED_GUESTS_QUERY_KEY } from "@/lib/constants/guest-moderation";
import { TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import { toast } from "@/lib/toast";
import {
  BLOCKED_GUESTS_PATH,
  blockedGuestPath,
  type BlockedGuest,
  type Result,
} from "@magic-vault/shared";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export const blockedGuestsQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: [BLOCKED_GUESTS_QUERY_KEY, orgId] as const,
    queryFn: async () => {
      const result = await apiGet<Result<BlockedGuest[]>>(`/api${BLOCKED_GUESTS_PATH}`);
      if (!result.success) throw new Error(result.message);
      return result.data ?? [];
    },
    enabled: !!orgId,
  });

export function useUnblockGuest(orgId: string | undefined) {
  const { t } = useTranslation("common");
  const queryClient = useQueryClient();
  const queryKey = blockedGuestsQueryOptions(orgId).queryKey;
  return useMutation({
    mutationFn: async (guest: BlockedGuest) => {
      const result = await apiDelete<Result<null>>(`/api${blockedGuestPath(guest.guid)}`);
      if (!result.success) throw new Error(result.message);
    },
    onMutate: async (guest) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (guests) => guests?.filter((blocked) => blocked.guid !== guest.guid));
      return { previous };
    },
    onSuccess: (_, guest) => toast.success(t("guestModeration.unblocked", { name: guest.guestName })),
    onError: (_, __, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      toast.error(t("guestModeration.blockFailed"));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [BLOCKED_GUESTS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: [CARD_RESERVATIONS_QUERY_KEY] });
    },
  });
}
