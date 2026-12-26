import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  addLookingForCards,
  lookingForListKeys,
  lookingForMatchesQueryOptions,
  removeLookingForCards,
} from "@/features/looking-for-list/api/looking-for-list";
import { toast } from "@/lib/toast";
import {
  toLookingForCardAddition,
  type LookingForCardRef,
  type LookingForChangeResult,
} from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function useTradeLookingForUpdate(tradedCards: LookingForCardRef[]) {
  const { t } = useTranslation("common");
  const queryClient = useQueryClient();
  const isEnabled = useFeatureFlag("lookingForList");
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const matchesOptions = lookingForMatchesQueryOptions(orgId, tradedCards);
  const { data: matches } = useQuery({
    ...matchesOptions,
    enabled: isEnabled && matchesOptions.enabled !== false,
  });
  const [isSaving, setIsSaving] = useState(false);
  const matchedCards = matches?.cards ?? [];

  const save = async (request: () => Promise<LookingForChangeResult>): Promise<boolean> => {
    setIsSaving(true);
    try {
      const result = await request();
      if (!result.success) {
        toast.error(
          result.errorCode === "forbidden"
            ? t("tradeOffers.lookingFor.managersOnly")
            : t("tradeOffers.lookingFor.updateFailed"),
        );
        return false;
      }
      await queryClient.invalidateQueries({ queryKey: lookingForListKeys.root(orgId) });
      return true;
    } catch {
      toast.error(t("tradeOffers.lookingFor.updateFailed"));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const removeMatchedCards = async () => {
    const removedCards = matchedCards;
    if (!(await save(() => removeLookingForCards(removedCards)))) return;
    toast.success(t("tradeOffers.lookingFor.removed", { count: removedCards.length }), {
      action: {
        label: t("tradeOffers.lookingFor.undo"),
        onClick: () =>
          void save(() => addLookingForCards(removedCards.map(toLookingForCardAddition))),
      },
    });
  };

  return {
    matchedCards,
    canEdit: matches?.canEdit ?? false,
    isSaving,
    removeMatchedCards: () => void removeMatchedCards(),
  };
}
