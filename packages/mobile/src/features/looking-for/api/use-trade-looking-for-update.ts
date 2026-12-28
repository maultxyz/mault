import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import {
  toLookingForCardAddition,
  type LookingForCardRef,
  type LookingForChangeResult,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import {
  addLookingForCards,
  lookingForListKeys,
  lookingForMatchesQueryOptions,
  removeLookingForCards,
} from "@/features/looking-for/api/looking-for-list";
import { useLookingForListEnabled } from "@/features/looking-for/api/use-looking-for-list-enabled";
import { useActiveOrgId } from "@/hooks/use-org";
import type { TradeLookingForUpdate } from "@/lib/interfaces/looking-for";

export function useTradeLookingForUpdate(tradedCards: LookingForCardRef[]): TradeLookingForUpdate {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isEnabled = useLookingForListEnabled();
  const orgId = useActiveOrgId();
  const options = lookingForMatchesQueryOptions(orgId, tradedCards);
  const { data: matches } = useQuery({ ...options, enabled: isEnabled && options.enabled !== false });
  const [isSaving, setIsSaving] = useState(false);
  const matchedCards = matches?.cards ?? [];

  const save = async (request: () => Promise<LookingForChangeResult>): Promise<boolean> => {
    setIsSaving(true);
    try {
      const result = await request();
      if (!result.success) {
        showToast({
          tone: "destructive",
          message: t(`lookingFor.saveErrors.${result.errorCode ?? "invalid"}`),
        });
        return false;
      }
      await queryClient.invalidateQueries({ queryKey: lookingForListKeys.root(orgId) });
      return true;
    } catch {
      showToast({ tone: "destructive", message: t("lookingFor.trade.updateFailed") });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const removeMatchedCards = async () => {
    const removedCards = matchedCards;
    const message = t("lookingFor.trade.removed", { count: removedCards.length });
    if (!(await save(() => removeLookingForCards(removedCards)))) return;
    AccessibilityInfo.announceForAccessibility(message);
    showToast({
      tone: "success",
      message,
      action: {
        label: t("recovery.undo"),
        onPress: () => void save(() => addLookingForCards(removedCards.map(toLookingForCardAddition))),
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
