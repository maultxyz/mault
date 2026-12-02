import { apiPost } from "@/lib/api/client";
import { CARD_RESERVATIONS_QUERY_KEY } from "@/lib/constants/card-reservations";
import { BLOCKED_GUESTS_QUERY_KEY } from "@/lib/constants/guest-moderation";
import { TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import type { GuestBlockChange, GuestReportSubmission } from "@/lib/interfaces/guest-moderation";
import { toast } from "@/lib/toast";
import {
  guestModerationPath,
  type CardReservation,
  type GuestModerationTarget,
  type Result,
  type TradeOffer,
} from "@magic-vault/shared";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

function setTargetBlocked(queryClient: QueryClient, target: GuestModerationTarget, isGuestBlocked: boolean) {
  if (target.source === "tradeOffer") {
    queryClient.setQueriesData<TradeOffer[]>({ queryKey: [TRADE_OFFERS_QUERY_KEY] }, (offers) =>
      Array.isArray(offers)
        ? offers.map((offer) => (offer.guid === target.guid ? { ...offer, isGuestBlocked } : offer))
        : offers,
    );
    return;
  }
  queryClient.setQueriesData<CardReservation[]>({ queryKey: [CARD_RESERVATIONS_QUERY_KEY] }, (reservations) =>
    Array.isArray(reservations)
      ? reservations.map((reservation) =>
          reservation.requestGuid === target.guid ? { ...reservation, isGuestBlocked } : reservation,
        )
      : reservations,
  );
}

function refreshModeratedLists(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
  void queryClient.invalidateQueries({ queryKey: [CARD_RESERVATIONS_QUERY_KEY] });
  void queryClient.invalidateQueries({ queryKey: [BLOCKED_GUESTS_QUERY_KEY] });
}

export function useGuestBlock() {
  const { t } = useTranslation("common");
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async ({ target, blocks }: GuestBlockChange) => {
      const result = await apiPost<Result<null>>(
        `/api${guestModerationPath(target, blocks ? "block-guest" : "unblock-guest")}`,
      );
      if (!result.success) throw new Error(result.message);
    },
    onMutate: ({ target, blocks }) => setTargetBlocked(queryClient, target, blocks),
    onSuccess: (_, { target, guestName, blocks }) => {
      if (!blocks) {
        toast.success(t("guestModeration.unblocked", { name: guestName }));
        return;
      }
      toast.success(t("guestModeration.blocked", { name: guestName }), {
        action: {
          label: t("guestModeration.undo"),
          onClick: () => mutation.mutate({ target, guestName, blocks: false }),
        },
      });
    },
    onError: (_, { target, blocks }) => {
      setTargetBlocked(queryClient, target, !blocks);
      toast.error(t("guestModeration.blockFailed"));
    },
    onSettled: () => refreshModeratedLists(queryClient),
  });
  return mutation;
}

export function useGuestReport() {
  const { t } = useTranslation("common");
  return useMutation({
    mutationFn: async ({ target, report }: GuestReportSubmission) => {
      const result = await apiPost<Result<null>>(`/api${guestModerationPath(target, "report")}`, report);
      if (!result.success) throw new Error(result.message);
    },
    onSuccess: () => toast.success(t("guestModeration.reported")),
    onError: () => toast.error(t("guestModeration.reportFailed")),
  });
}
