import {
  deleteFoilLightingCalibrationCards,
  foilLightingCalibrationCardsQueryOptions,
  saveFoilLightingCalibrationCard,
  saveFoilLightingCalibrationCardRemoved,
} from "@/features/calibration/api/foil-lighting-calibration-cards";
import { useDevice } from "@/features/calibration/api/use-device";
import { useOrg } from "@/features/companies/api/use-organization";
import { NO_FOIL_LIGHTING_CALIBRATION_CARDS } from "@/lib/constants/calibration";
import type { FoilLightingCardRemovedChange } from "@/lib/interfaces/calibration";
import type {
  FoilLightingCalibrationCard,
  NewFoilLightingCalibrationCard,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

export function useFoilLightingCalibrationCards() {
  const { t } = useTranslation("calibration");
  const { activeOrg } = useOrg();
  const deviceGuid = useDevice()?.guid;
  const queryClient = useQueryClient();
  const options = foilLightingCalibrationCardsQueryOptions(
    activeOrg?.id,
    deviceGuid,
  );
  const query = useQuery(options);
  const { queryKey } = options;

  const saveCard = useCallback(
    async (card: NewFoilLightingCalibrationCard) => {
      if (!deviceGuid) throw new Error("No sorter is selected.");
      const saved = await saveFoilLightingCalibrationCard(deviceGuid, card);
      queryClient.setQueryData<FoilLightingCalibrationCard[]>(
        queryKey,
        (cards = []) => [...cards, saved],
      );
    },
    [deviceGuid, queryClient, queryKey],
  );

  const writeRemoved = (cardGuid: string, isRemoved: boolean) =>
    queryClient.setQueryData<FoilLightingCalibrationCard[]>(queryKey, (cards) =>
      cards?.map((card) =>
        card.guid === cardGuid ? { ...card, isRemoved } : card,
      ),
    );
  const removedMutation = useMutation({
    mutationFn: ({ cardGuid, isRemoved }: FoilLightingCardRemovedChange) =>
      saveFoilLightingCalibrationCardRemoved(deviceGuid!, cardGuid, isRemoved),
    onMutate: ({ cardGuid, isRemoved }) => {
      writeRemoved(cardGuid, isRemoved);
    },
    onError: (_error, { cardGuid, isRemoved }) => {
      writeRemoved(cardGuid, !isRemoved);
      toast.error(t("foilLightingCalibration.cardChangeFailed"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteFoilLightingCalibrationCards(deviceGuid!),
    onSuccess: () => queryClient.setQueryData(queryKey, []),
    onError: () => {
      toast.error(t("foilLightingCalibration.cardChangeFailed"));
    },
  });

  return {
    cards: query.data ?? NO_FOIL_LIGHTING_CALIBRATION_CARDS,
    isLoaded: query.data !== undefined,
    isLoadFailed: query.isError,
    reload: query.refetch,
    saveCard,
    setCardRemoved: removedMutation.mutate,
    deleteAllCards: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
  };
}
