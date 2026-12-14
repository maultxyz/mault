import {
  markOutgoingTradeOfferDeclinesSeen,
  outgoingTradeOffersQueryOptions,
} from "@/features/trade-offers/api/outgoing-trade-offers";
import { useAuthSession } from "@/lib/auth";
import { OUTGOING_TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import type { OutgoingTradeOffer } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useOutgoingTradeOffers() {
  const { data } = useAuthSession();
  return useQuery(outgoingTradeOffersQueryOptions(data?.user?.id));
}

export function useDeclinedTradeOfferAlerts(): OutgoingTradeOffer[] {
  const { data } = useOutgoingTradeOffers();
  return (data ?? []).filter((offer) => offer.hasUnseenDecline === true);
}

export function useMarkTradeOfferDeclinesSeen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (guids: string[]) => markOutgoingTradeOfferDeclinesSeen(guids),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [OUTGOING_TRADE_OFFERS_QUERY_KEY] }),
  });
}
