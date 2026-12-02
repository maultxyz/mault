import { BLOCKED_GUESTS_PATH, blockedGuestPath, type BlockedGuest, type Result } from "@magic-vault/shared";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { apiDelete, apiGet, unwrap } from "@/lib/api/client";
import { BUSINESS_RESERVATIONS_QUERY_KEY } from "@/lib/constants/business";
import { BLOCKED_GUESTS_QUERY_KEY } from "@/lib/constants/guest-moderation";
import { TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";

export const blockedGuestsQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: [BLOCKED_GUESTS_QUERY_KEY, orgId] as const,
    queryFn: () => unwrap(apiGet<Result<BlockedGuest[]>>(`/api${BLOCKED_GUESTS_PATH}`)),
    enabled: !!orgId && isEnabled,
  });

export function useUnblockGuest(orgId: string | null) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const queryKey = [BLOCKED_GUESTS_QUERY_KEY, orgId] as const;
  return useMutation({
    mutationFn: (guest: BlockedGuest) => unwrap(apiDelete<Result<null>>(`/api${blockedGuestPath(guest.guid)}`)),
    onMutate: async (guest) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<BlockedGuest[]>(queryKey);
      queryClient.setQueryData<BlockedGuest[]>(queryKey, (guests) =>
        guests?.filter((blocked) => blocked.guid !== guest.guid),
      );
      return { previous };
    },
    onSuccess: (_, guest) => {
      const message = t("guestModeration.unblocked", { name: guest.guestName });
      AccessibilityInfo.announceForAccessibility(message);
      showToast({ message, tone: "success" });
    },
    onError: (_, __, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      showToast({ message: t("guestModeration.blockFailed"), tone: "destructive" });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [BLOCKED_GUESTS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: BUSINESS_RESERVATIONS_QUERY_KEY });
    },
  });
}
