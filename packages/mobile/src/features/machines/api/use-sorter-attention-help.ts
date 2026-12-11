import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { MachineAttention } from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useIsSortersPageEnabled(): boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return billing.data?.featureFlags?.sortersPage === true;
}

export function useSorterAttentionHelp() {
  const { t } = useTranslation();
  const isEnabled = useIsSortersPageEnabled();
  return useCallback(
    (attention: MachineAttention | null | undefined): string | undefined => {
      if (!attention) return undefined;
      const help = isEnabled ? t(`machines.attention.howToFix.${attention.kind}`) : null;
      return [attention.detail, help].filter(Boolean).join("\n\n") || undefined;
    },
    [isEnabled, t],
  );
}
