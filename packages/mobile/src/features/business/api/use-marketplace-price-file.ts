import {
  exportFilename,
  marketplaceByKey,
  UNMATCHED_EXPORT_CARDS_FILENAME_SLUG,
  unmatchedExportCardCount,
  unmatchedExportCardsCsv,
  type MarketplaceKey,
  type MarketplacePriceFile,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { confirmMarketplacePriceFileSent, createMarketplacePriceFile } from "@/features/business/api/business";
import { shareCsv } from "@/features/cards/lib/share-csv";
import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";
import { errorMessageWithReason } from "@/lib/error-reason";

export function useMarketplacePriceFile() {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const counted = (key: string, count: number, marketplace: MarketplaceKey) =>
    t(`business.priceFile.${key}`, {
      count,
      formattedCount: count.toLocaleString(i18n.language),
      marketplace: marketplaceByKey(marketplace)?.name,
    });
  const confirmSent = useMutation({
    mutationFn: confirmMarketplacePriceFileSent,
    onSuccess: ({ updatedCopyCount }, { marketplace }) => {
      void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
      showToast({ message: counted("confirmed", updatedCopyCount, marketplace), tone: "success" });
    },
    onError: (error) =>
      showToast({
        message: errorMessageWithReason(t("business.priceFile.confirmFailed"), error, t),
        tone: "destructive",
      }),
  });
  const askWhetherImported = (file: MarketplacePriceFile) =>
    Alert.alert(
      t("business.priceFile.downloadedTitle", { marketplace: marketplaceByKey(file.marketplace)?.name }),
      t("business.priceFile.downloadedDescription"),
      [
        { text: t("business.priceFile.notYet"), style: "cancel" },
        { text: t("business.priceFile.confirm"), onPress: () => confirmSent.mutate(file) },
      ],
    );
  const offerUnmatchedCards = (file: MarketplacePriceFile) =>
    new Promise<boolean>((resolve) =>
      Alert.alert(
        t("business.priceFile.title"),
        [
          counted(file.copyCount > 0 ? "inFile" : "nothingInFile", file.copyCount, file.marketplace),
          counted("unmatched", unmatchedExportCardCount(file.unmatchedCards), file.marketplace),
        ].join("\n\n"),
        [
          { text: t("business.priceFile.downloadUnmatched"), onPress: () => resolve(true) },
          { text: t("business.priceFile.continue"), style: "cancel", onPress: () => resolve(false) },
        ],
        { cancelable: false },
      ),
    );
  const createFile = useMutation({
    mutationFn: async (marketplace: MarketplaceKey) => {
      const file = await createMarketplacePriceFile(marketplace);
      if (file.unmatchedCards.length > 0 && (await offerUnmatchedCards(file))) {
        await shareCsv(
          unmatchedExportCardsCsv(file.unmatchedCards),
          exportFilename({ filenameSlug: UNMATCHED_EXPORT_CARDS_FILENAME_SLUG }, marketplace),
        );
      }
      if (file.copyCount > 0) await shareCsv(file.csv, file.filename);
      return file;
    },
    onSuccess: (file) => {
      if (file.copyCount > 0) askWhetherImported(file);
      else if (file.unmatchedCards.length === 0) {
        showToast({ message: counted("nothingInFile", 0, file.marketplace) });
      }
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("business.priceFile.failed"), error, t), tone: "destructive" }),
  });
  const askToCreateFile = (marketplace: MarketplaceKey) =>
    Alert.alert(
      t("business.priceFile.forMarketplace", { marketplace: marketplaceByKey(marketplace)?.name }),
      t(`business.priceFile.how.${marketplace}`),
      [
        { text: t("business.priceFile.cancel"), style: "cancel" },
        { text: t("business.priceFile.download"), onPress: () => createFile.mutate(marketplace) },
      ],
    );
  return { askToCreateFile, isPending: createFile.isPending || confirmSent.isPending };
}
