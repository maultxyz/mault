import {
  businessKeys,
  confirmMarketplacePriceFileSent,
  createMarketplacePriceFile,
} from "@/features/business/api/business";
import { downloadBlob } from "@/lib/download";
import { toast } from "@/lib/toast";
import { marketplaceByKey, type MarketplaceKey, type MarketplacePriceFile } from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useMarketplacePriceFile() {
  const { t, i18n } = useTranslation("business");
  const queryClient = useQueryClient();
  const createFile = useMutation({
    mutationFn: async (marketplace: MarketplaceKey) => {
      const result = await createMarketplacePriceFile(marketplace);
      if (!result.success || !result.data) throw new Error(result.message || t("priceFile.failed"));
      return result.data;
    },
    onSuccess: (file) => {
      if (file.copyCount > 0) downloadBlob(new Blob([file.csv], { type: "text/csv;charset=utf-8" }), file.filename);
    },
    onError: (error) => toast.error(error.message),
  });
  const confirmSent = useMutation({
    mutationFn: async (file: MarketplacePriceFile) => {
      const result = await confirmMarketplacePriceFileSent(file);
      if (!result.success || !result.data) throw new Error(result.message || t("priceFile.confirmFailed"));
      return { marketplace: file.marketplace, count: result.data.updatedCopyCount };
    },
    onSuccess: ({ marketplace, count }) => {
      void queryClient.invalidateQueries({ queryKey: businessKeys.root() });
      toast.success(
        t("priceFile.confirmed", {
          count,
          formattedCount: count.toLocaleString(i18n.language),
          marketplace: marketplaceByKey(marketplace)?.name,
        }),
      );
    },
    onError: (error) => toast.error(error.message),
  });
  return { createFile, confirmSent };
}
