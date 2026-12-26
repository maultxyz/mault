import {
  DEFAULT_BUYLIST_CONFIG,
  intakeCardWithOffer,
  intakeLotWithCardChanges,
  type IntakeLotCard,
  type IntakeLotDetail,
  type PagedList,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { intakeLotCardsQueryOptions, intakeLotQueryOptions } from "@/features/business/api/business";
import { businessSettingsQueryOptions } from "@/features/business/api/business-access";
import { setCardAcquisitionCost } from "@/features/business/api/card-cost";
import { useCardDeletion } from "@/features/cards/api/use-card-deletion";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { BUSINESS_INTAKE_QUERY_KEY } from "@/lib/constants/business";
import type { IntakeCardsSnapshot, IntakeOfferChange } from "@/lib/interfaces/business";

export function useIntakeCardEdits(lotGuid: string) {
  const { t } = useTranslation();
  const { format } = usePricing();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const deleteCards = useCardDeletion();
  const buylist = useQuery(businessSettingsQueryOptions(orgId)).data?.settings.buylist ?? DEFAULT_BUYLIST_CONFIG;
  const cardsKey = intakeLotCardsQueryOptions(lotGuid).queryKey;
  const lotKey = intakeLotQueryOptions(lotGuid).queryKey;

  const snapshot = (): IntakeCardsSnapshot => ({
    cards: queryClient.getQueryData(cardsKey),
    lot: queryClient.getQueryData(lotKey),
  });
  const restore = (previous: IntakeCardsSnapshot) => {
    queryClient.setQueryData(cardsKey, previous.cards);
    queryClient.setQueryData(lotKey, previous.lot);
  };
  const patchCards = (patch: (cards: IntakeLotCard[]) => IntakeLotCard[], removedCount = 0) =>
    queryClient.setQueryData<InfiniteData<PagedList<IntakeLotCard>>>(cardsKey, (current) =>
      current
        ? {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              items: patch(page.items),
              total: Math.max(0, page.total - removedCount),
            })),
          }
        : current,
    );
  const patchLot = (patch: (lot: IntakeLotDetail) => IntakeLotDetail) =>
    queryClient.setQueryData<IntakeLotDetail>(lotKey, (current) => (current ? patch(current) : current));

  const offerMutation = useMutation({
    mutationFn: ({ card, offer }: IntakeOfferChange) => setCardAcquisitionCost(card.scanId, offer),
    onMutate: async ({ card, offer }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: cardsKey }),
        queryClient.cancelQueries({ queryKey: lotKey }),
      ]);
      const previous = snapshot();
      const changed = intakeCardWithOffer(card, offer, buylist);
      patchCards((cards) => cards.map((entry) => (entry.scanId === card.scanId ? changed : entry)));
      patchLot((lot) =>
        intakeLotWithCardChanges(
          {
            ...lot,
            belowMinimumScanIds: changed.belowMinimum
              ? [...new Set([...lot.belowMinimumScanIds, card.scanId])]
              : lot.belowMinimumScanIds.filter((scanId) => scanId !== card.scanId),
          },
          { offerDelta: (changed.offer ?? 0) - (card.offer ?? 0) },
          buylist,
        ),
      );
      return previous;
    },
    onSuccess: (_result, { card, offer }) =>
      AccessibilityInfo.announceForAccessibility(
        t("business.intake.offerSaved", {
          name: card.card.name,
          amount: format(intakeCardWithOffer(card, offer, buylist).offer ?? 0),
        }),
      ),
    onError: (error, change, previous) => {
      if (previous) restore(previous);
      showToast({
        message: error instanceof Error && error.message ? error.message : t("business.intake.offerSaveFailed"),
        tone: "destructive",
        action: { label: t("recovery.retry"), onPress: () => offerMutation.mutate(change) },
      });
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: BUSINESS_INTAKE_QUERY_KEY }),
  });

  const removeCards = (collectionGuid: string, cards: IntakeLotCard[]) => {
    if (cards.length === 0) return;
    const scanIds = new Set(cards.map((card) => card.scanId));
    let previous: IntakeCardsSnapshot | null = null;
    deleteCards({
      collectionGuid,
      scanIds: [...scanIds],
      message:
        cards.length === 1
          ? t("business.intake.removedCard", { name: cards[0].card.name })
          : t("business.intake.removedCards", { count: cards.length }),
      onHidden: () => {
        previous = snapshot();
        patchCards((entries) => entries.filter((entry) => !scanIds.has(entry.scanId)), scanIds.size);
        patchLot((lot) =>
          intakeLotWithCardChanges(
            { ...lot, belowMinimumScanIds: lot.belowMinimumScanIds.filter((scanId) => !scanIds.has(scanId)) },
            { removedCards: cards },
            buylist,
          ),
        );
      },
      onRestored: () => {
        if (previous) restore(previous);
      },
      onCommitted: () => void queryClient.invalidateQueries({ queryKey: BUSINESS_INTAKE_QUERY_KEY }),
    });
  };

  const removeCardsBelowMinimum = (collectionGuid: string, belowMinimumScanIds: string[]) => {
    const scanIds = new Set(belowMinimumScanIds);
    let previous: IntakeCardsSnapshot | null = null;
    deleteCards({
      collectionGuid,
      scanIds: belowMinimumScanIds,
      message: t("business.intake.removedCards", { count: belowMinimumScanIds.length }),
      onHidden: () => {
        previous = snapshot();
        patchCards((entries) => entries.filter((entry) => !scanIds.has(entry.scanId)), scanIds.size);
        patchLot((lot) => ({
          ...lot,
          cardCount: Math.max(0, lot.cardCount - scanIds.size),
          belowMinimumScanIds: lot.belowMinimumScanIds.filter((scanId) => !scanIds.has(scanId)),
        }));
      },
      onRestored: () => {
        if (previous) restore(previous);
      },
      onCommitted: () => void queryClient.invalidateQueries({ queryKey: BUSINESS_INTAKE_QUERY_KEY }),
    });
  };

  return {
    buylist,
    saveOffer: (change: IntakeOfferChange) => offerMutation.mutate(change),
    removeCards,
    removeCardsBelowMinimum,
  };
}
