import {
  businessKeys,
  markPriceWarningsReviewed,
  priceWarningSummaryQueryOptions,
} from "@/features/business/api/business";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { toast } from "@/lib/toast";
import type { PriceWarningSummary } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function usePriceWarningsEnabled(): boolean {
  const isFlagOn = useFeatureFlag("priceWarnings");
  const hasBusinessTools = useHasBusinessTools();
  return isFlagOn && hasBusinessTools;
}

export function usePriceWarningSummary(): PriceWarningSummary | null {
  const { activeOrg } = useOrg();
  const isEnabled = usePriceWarningsEnabled();
  const { data } = useQuery(priceWarningSummaryQueryOptions(activeOrg?.id, isEnabled));
  return isEnabled && data && data.count > 0 ? data : null;
}

export function useMarkPriceWarningsReviewed() {
  const { t } = useTranslation("business");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markPriceWarningsReviewed,
    onSuccess: async ({ reviewedCount }) => {
      await queryClient.invalidateQueries({ queryKey: businessKeys.priceWarningsRoot() });
      toast.success(t("priceWarnings.reviewed", { count: reviewedCount }));
    },
    onError: () => toast.error(t("priceWarnings.reviewFailed")),
  });
}
