import type { PriceWarningSummary } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { markPriceWarningsReviewed, priceWarningSummaryQueryOptions } from "@/features/business/api/business";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { PRICE_WARNINGS_QUERY_KEY } from "@/lib/constants/business";

export function usePriceWarningsEnabled(): boolean {
  const hasBusinessTools = useHasBusinessTools();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return hasBusinessTools && billing.data?.featureFlags?.priceWarnings === true;
}

export function usePriceWarningSummary(): PriceWarningSummary | null {
  const orgId = useActiveOrgId();
  const isEnabled = usePriceWarningsEnabled();
  const { data } = useQuery(priceWarningSummaryQueryOptions(orgId, isEnabled));
  return isEnabled && data && data.count > 0 ? data : null;
}

export function useMarkPriceWarningsReviewed() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markPriceWarningsReviewed,
    onSuccess: async ({ reviewedCount }) => {
      await queryClient.invalidateQueries({ queryKey: PRICE_WARNINGS_QUERY_KEY });
      showToast({ message: t("business.priceWarnings.reviewed", { count: reviewedCount }) });
    },
    onError: () => showToast({ message: t("business.priceWarnings.reviewFailed") }),
  });
}
