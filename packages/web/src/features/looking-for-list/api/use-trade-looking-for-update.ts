import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  lookingForListKeys,
  lookingForListQueryOptions,
  saveLookingForList,
} from "@/features/looking-for-list/api/looking-for-list";
import { toast } from "@/lib/toast";
import {
  lookingForCardsInTrade,
  withoutLookingForCards,
  type LookingForCard,
  type LookingForCardRef,
  type LookingForListSettings,
} from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function useTradeLookingForUpdate(tradedCards: LookingForCardRef[]) {
  const { t } = useTranslation("common");
  const queryClient = useQueryClient();
  const isEnabled = useFeatureFlag("lookingForList");
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const { data: settings } = useQuery({
    ...lookingForListQueryOptions(orgId),
    enabled: isEnabled && !!orgId,
  });
  const [isSaving, setIsSaving] = useState(false);
  const matchedCards = useMemo(
    () => lookingForCardsInTrade(settings?.cards ?? [], tradedCards),
    [settings, tradedCards],
  );

  const saveList = async (cards: LookingForCard[]): Promise<boolean> => {
    setIsSaving(true);
    try {
      const result = await saveLookingForList(cards);
      if (!result.success || !result.data) {
        toast.error(
          result.errorCode === "forbidden"
            ? t("tradeOffers.lookingFor.managersOnly")
            : t("tradeOffers.lookingFor.updateFailed"),
        );
        return false;
      }
      queryClient.setQueryData<LookingForListSettings>(
        lookingForListKeys.settings(orgId),
        result.data,
      );
      return true;
    } catch {
      toast.error(t("tradeOffers.lookingFor.updateFailed"));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const removeMatchedCards = async () => {
    if (!settings) return;
    const listBeforeRemoval = settings.cards;
    const removedCount = matchedCards.length;
    const isRemoved = await saveList(withoutLookingForCards(listBeforeRemoval, matchedCards));
    if (!isRemoved) return;
    toast.success(t("tradeOffers.lookingFor.removed", { count: removedCount }), {
      action: {
        label: t("tradeOffers.lookingFor.undo"),
        onClick: () => void saveList(listBeforeRemoval),
      },
    });
  };

  return {
    matchedCards,
    canEdit: settings?.canEdit ?? false,
    isSaving,
    removeMatchedCards: () => void removeMatchedCards(),
  };
}
