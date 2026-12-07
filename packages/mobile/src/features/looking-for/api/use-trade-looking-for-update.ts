import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import {
  lookingForCardsInTrade,
  withoutLookingForCards,
  type LookingForCard,
  type LookingForCardRef,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { lookingForListQueryOptions, saveLookingForList } from "@/features/looking-for/api/looking-for-list";
import { useLookingForListEnabled } from "@/features/looking-for/api/use-looking-for-list-enabled";
import { useActiveOrgId } from "@/hooks/use-org";
import type { TradeLookingForUpdate } from "@/lib/interfaces/looking-for";

export function useTradeLookingForUpdate(tradedCards: LookingForCardRef[]): TradeLookingForUpdate {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isEnabled = useLookingForListEnabled();
  const options = lookingForListQueryOptions(useActiveOrgId());
  const { data: settings } = useQuery({ ...options, enabled: isEnabled && options.enabled !== false });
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
        showToast({
          tone: "destructive",
          message: t(`lookingFor.saveErrors.${result.errorCode ?? "invalid"}`),
        });
        return false;
      }
      queryClient.setQueryData(options.queryKey, result.data);
      return true;
    } catch {
      showToast({ tone: "destructive", message: t("lookingFor.trade.updateFailed") });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const removeMatchedCards = async () => {
    if (!settings) return;
    const listBeforeRemoval = settings.cards;
    const message = t("lookingFor.trade.removed", { count: matchedCards.length });
    const isRemoved = await saveList(withoutLookingForCards(listBeforeRemoval, matchedCards));
    if (!isRemoved) return;
    AccessibilityInfo.announceForAccessibility(message);
    showToast({
      tone: "success",
      message,
      action: { label: t("recovery.undo"), onPress: () => void saveList(listBeforeRemoval) },
    });
  };

  return {
    matchedCards,
    canEdit: settings?.canEdit ?? false,
    isSaving,
    removeMatchedCards: () => void removeMatchedCards(),
  };
}
