import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { marketplaceByKey, marketplacePriceUpdateSummary } from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { updateMarketplacePrices } from "@/features/business/api/business";
import { MARKETPLACE_PRICE_UPDATES_QUERY_KEY } from "@/lib/constants/business";
import { ACTION_SUMMARY_TOAST_TONES } from "@/lib/constants/action-summary";
import { errorMessageWithReason } from "@/lib/error-reason";

export function useUpdateMarketplacePrices() {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateMarketplacePrices,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: MARKETPLACE_PRICE_UPDATES_QUERY_KEY });
      const summary = marketplacePriceUpdateSummary(result);
      showToast({
        message: summary.notices
          .map(({ key, marketplace, count }) =>
            t(`business.overview.priceUpdates.${key}`, {
              marketplace: marketplace ? (marketplaceByKey(marketplace)?.name ?? marketplace) : undefined,
              ...(count === undefined ? {} : { count, formattedCount: count.toLocaleString(i18n.language) }),
            }),
          )
          .join(" "),
        tone: ACTION_SUMMARY_TOAST_TONES[summary.tone],
      });
    },
    onError: (error) =>
      showToast({
        message: errorMessageWithReason(t("business.overview.priceUpdates.failed"), error, t),
        tone: "destructive",
      }),
  });
}
