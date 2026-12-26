import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { WarnAboutMissingTcgplayerIds } from "@/lib/interfaces/cards";
import { showMissingTcgplayerIdWarning } from "@/lib/missing-tcgplayer-id-warning";
import { cardsWithoutTcgplayerId } from "@magic-vault/shared";
import { useCallback } from "react";

export function useMissingTcgplayerIdWarning(): WarnAboutMissingTcgplayerIds {
  const isEnabled = useFeatureFlag("missingTcgplayerIdWarning");
  return useCallback(
    async (adapter, csv, exportName) => {
      if (!isEnabled || !adapter.usesTcgplayerSkus) return;
      const cards = cardsWithoutTcgplayerId(adapter, await csv.text());
      if (cards.length > 0) await showMissingTcgplayerIdWarning({ cards, exportName });
    },
    [isEnabled],
  );
}
