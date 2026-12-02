import {
  guestModerationPath,
  type CardReservation,
  type GuestModerationTarget,
  type Result,
  type TradeOffer,
} from "@magic-vault/shared";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { apiPost, unwrap } from "@/lib/api/client";
import { BUSINESS_RESERVATIONS_QUERY_KEY } from "@/lib/constants/business";
import { BLOCKED_GUESTS_QUERY_KEY } from "@/lib/constants/guest-moderation";
import { TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import type { GuestBlockChange, GuestReportSubmission } from "@/lib/interfaces/guest-moderation";

function setTargetBlocked(queryClient: QueryClient, target: GuestModerationTarget, isGuestBlocked: boolean) {
  if (target.source === "tradeOffer") {
    queryClient.setQueriesData<TradeOffer[]>({ queryKey: [TRADE_OFFERS_QUERY_KEY] }, (offers) =>
      Array.isArray(offers)
        ? offers.map((offer) => (offer.guid === target.guid ? { ...offer, isGuestBlocked } : offer))
        : offers,
    );
    return;
  }
  queryClient.setQueriesData<CardReservation[]>({ queryKey: BUSINESS_RESERVATIONS_QUERY_KEY }, (reservations) =>
    Array.isArray(reservations)
      ? reservations.map((reservation) =>
          reservation.requestGuid === target.guid ? { ...reservation, isGuestBlocked } : reservation,
        )
      : reservations,
  );
}

export function useGuestBlock() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const mutation = useMutation({
    mutationFn: ({ target, blocks }: GuestBlockChange) =>
      unwrap(apiPost<Result<null>>(`/api${guestModerationPath(target, blocks ? "block-guest" : "unblock-guest")}`)),
    onMutate: ({ target, blocks }) => setTargetBlocked(queryClient, target, blocks),
    onSuccess: (_, { target, guestName, blocks }) => {
      const message = t(blocks ? "guestModeration.blocked" : "guestModeration.unblocked", { name: guestName });
      AccessibilityInfo.announceForAccessibility(message);
      showToast({
        message,
        tone: "success",
        action: blocks
          ? { label: t("recovery.undo"), onPress: () => mutation.mutate({ target, guestName, blocks: false }) }
          : undefined,
      });
    },
    onError: (_, { target, blocks }) => {
      setTargetBlocked(queryClient, target, !blocks);
      showToast({ message: t("guestModeration.blockFailed"), tone: "destructive" });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: BUSINESS_RESERVATIONS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: [BLOCKED_GUESTS_QUERY_KEY] });
    },
  });
  return mutation;
}

export function useGuestReport() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  return useMutation({
    mutationFn: ({ target, report }: GuestReportSubmission) =>
      unwrap(apiPost<Result<null>>(`/api${guestModerationPath(target, "report")}`, report)),
    onSuccess: () => {
      const message = t("guestModeration.reported");
      AccessibilityInfo.announceForAccessibility(message);
      showToast({ message, tone: "success" });
    },
  });
}
