import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { MachineAttentionKind } from "@magic-vault/shared";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function useIsSortersPageEnabled(): boolean {
  return useFeatureFlag("sortersPage");
}

export function useSorterAttentionHelp() {
  const { t } = useTranslation("scanner");
  const isEnabled = useIsSortersPageEnabled();
  return useCallback(
    (kind: MachineAttentionKind | null | undefined): string | null =>
      isEnabled && kind ? t(`stations.attention.howToFix.${kind}`) : null,
    [isEnabled, t],
  );
}
