import {
  businessKeys,
  setCardAcquisitionCost,
} from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import type { IntakeOfferChange } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import {
  DEFAULT_BUYLIST_CONFIG,
  intakeCardWithOffer,
  intakeLotWithCardChanges,
  type IntakeLotCard,
  type IntakeLotDetail,
  type PagedList,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useSaveIntakeOffer(lotGuid: string) {
  const { t } = useTranslation("business");
  const queryClient = useQueryClient();
  const { settings } = useBusinessAccess();
  const buylist = settings?.buylist ?? DEFAULT_BUYLIST_CONFIG;
  const cardsFilter = {
    queryKey: [...businessKeys.intakeRoot(), "lot-cards", lotGuid],
  };
  const lotKey = businessKeys.intakeLot(lotGuid);

  const mutation = useMutation({
    mutationFn: async ({ card, offer }: IntakeOfferChange) => {
      const result = await setCardAcquisitionCost(card.scanId, { cost: offer });
      if (!result.success) throw new Error(result.message || t("offerEditor.saveFailed"));
      return result;
    },
    onMutate: async ({ card, offer }) => {
      await Promise.all([
        queryClient.cancelQueries(cardsFilter),
        queryClient.cancelQueries({ queryKey: lotKey }),
      ]);
      const previousCards = queryClient.getQueriesData<PagedList<IntakeLotCard>>(cardsFilter);
      const previousLot = queryClient.getQueryData<IntakeLotDetail>(lotKey);
      const changed = intakeCardWithOffer(card, offer, buylist);
      queryClient.setQueriesData<PagedList<IntakeLotCard>>(cardsFilter, (page) =>
        page
          ? {
              ...page,
              items: page.items.map((entry) =>
                entry.scanId === card.scanId ? changed : entry,
              ),
            }
          : page,
      );
      queryClient.setQueryData<IntakeLotDetail>(lotKey, (lot) =>
        lot
          ? intakeLotWithCardChanges(
              {
                ...lot,
                belowMinimumScanIds: changed.belowMinimum
                  ? [...new Set([...lot.belowMinimumScanIds, card.scanId])]
                  : lot.belowMinimumScanIds.filter((scanId) => scanId !== card.scanId),
              },
              { offerDelta: (changed.offer ?? 0) - (card.offer ?? 0) },
              buylist,
            )
          : lot,
      );
      return { previousCards, previousLot };
    },
    onError: (error, _change, context) => {
      for (const [key, data] of context?.previousCards ?? []) {
        queryClient.setQueryData(key, data);
      }
      if (context) queryClient.setQueryData(lotKey, context.previousLot);
      toast.error(error.message || t("offerEditor.saveFailed"));
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: businessKeys.intakeRoot() }),
  });

  return {
    buylist,
    saveOffer: (change: IntakeOfferChange) => mutation.mutate(change),
  };
}
