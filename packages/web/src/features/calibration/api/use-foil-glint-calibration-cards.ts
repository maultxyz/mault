import {
  deleteFoilGlintCalibrationCards,
  foilGlintCalibrationCardsQueryOptions,
  saveFoilGlintCalibrationCard,
  saveFoilGlintCalibrationCardRemoved,
} from "@/features/calibration/api/foil-glint-calibration-cards";
import { useDevice } from "@/features/calibration/api/use-device";
import { useOrg } from "@/features/companies/api/use-organization";
import { NO_FOIL_GLINT_CALIBRATION_CARDS } from "@/lib/constants/calibration";
import type { FoilGlintCardRemovedChange } from "@/lib/interfaces/calibration";
import type {
  FoilGlintCalibrationCard,
  NewFoilGlintCalibrationCard,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

export function useFoilGlintCalibrationCards(isOpen: boolean) {
  const { t } = useTranslation("calibration");
  const { activeOrg } = useOrg();
  const deviceGuid = useDevice()?.guid;
  const queryClient = useQueryClient();
  const options = foilGlintCalibrationCardsQueryOptions(
    activeOrg?.id,
    deviceGuid,
  );
  const query = useQuery({ ...options, enabled: options.enabled && isOpen });
  const { queryKey } = options;

  const saveCard = useCallback(
    async (card: NewFoilGlintCalibrationCard) => {
      if (!deviceGuid) throw new Error("No sorter is selected.");
      const saved = await saveFoilGlintCalibrationCard(deviceGuid, card);
      queryClient.setQueryData<FoilGlintCalibrationCard[]>(
        queryKey,
        (cards = []) => [...cards, saved],
      );
    },
    [deviceGuid, queryClient, queryKey],
  );

  const writeRemoved = (cardGuid: string, isRemoved: boolean) =>
    queryClient.setQueryData<FoilGlintCalibrationCard[]>(queryKey, (cards) =>
      cards?.map((card) =>
        card.guid === cardGuid ? { ...card, isRemoved } : card,
      ),
    );
  const removedMutation = useMutation({
    mutationFn: ({ cardGuid, isRemoved }: FoilGlintCardRemovedChange) =>
      saveFoilGlintCalibrationCardRemoved(deviceGuid!, cardGuid, isRemoved),
    onMutate: ({ cardGuid, isRemoved }) => {
      writeRemoved(cardGuid, isRemoved);
    },
    onError: (_error, { cardGuid, isRemoved }) => {
      writeRemoved(cardGuid, !isRemoved);
      toast.error(t("foilLightingCalibration.cardChangeFailed"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteFoilGlintCalibrationCards(deviceGuid!),
    onSuccess: () => queryClient.setQueryData(queryKey, []),
    onError: () => {
      toast.error(t("foilLightingCalibration.cardChangeFailed"));
    },
  });

  return {
    cards: query.data ?? NO_FOIL_GLINT_CALIBRATION_CARDS,
    isLoaded: query.data !== undefined,
    isLoadFailed: query.isError,
    reload: query.refetch,
    saveCard,
    setCardRemoved: removedMutation.mutate,
    deleteAllCards: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
  };
}
