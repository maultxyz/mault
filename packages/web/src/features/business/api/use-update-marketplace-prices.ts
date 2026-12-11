import { businessKeys, updateMarketplacePrices } from "@/features/business/api/business";
import { useOrg } from "@/features/companies/api/use-organization";
import { toast } from "@/lib/toast";
import { marketplaceByKey, marketplacePriceUpdateSummary } from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useUpdateMarketplacePrices() {
  const { t, i18n } = useTranslation("business");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const numberFormat = new Intl.NumberFormat(i18n.language);
  return useMutation({
    mutationFn: async () => {
      const result = await updateMarketplacePrices();
      if (!result.success || !result.data) throw new Error(result.message || t("priceUpdates.failed"));
      return result.data;
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: businessKeys.marketplacePriceUpdates(activeOrg?.id) });
      const summary = marketplacePriceUpdateSummary(result);
      const [title, ...details] = summary.notices.map(({ key, marketplace, count }) =>
        t(`priceUpdates.${key}`, {
          marketplace: marketplace ? (marketplaceByKey(marketplace)?.name ?? marketplace) : undefined,
          ...(count === undefined ? {} : { count, formattedCount: numberFormat.format(count) }),
        }),
      );
      const description = details.join(" ") || undefined;
      if (summary.tone === "error") toast.error(title, { description });
      else if (summary.tone === "success") toast.success(title, { description });
      else toast.info(title, { description });
    },
    onError: (error) => toast.error(error.message),
  });
}
