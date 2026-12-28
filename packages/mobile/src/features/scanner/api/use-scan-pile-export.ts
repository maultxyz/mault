import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  exportFilename,
  SCAN_PILE_EXPORT_PATH,
  scanPileExportCards,
  scanPileGameKeys,
  type Result,
  type ScanPileCard,
  type ScanPileCsvExportRequest,
  type ScanPileExportFile,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { shareCsv } from "@/features/cards/lib/share-csv";
import { warnAboutUnmatchedExportCards } from "@/features/cards/lib/warn-about-unmatched-export-cards";
import { useExportAdapters } from "@/features/csv-export-templates/api/use-export-adapters";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { apiPost, unwrap } from "@/lib/api/client";
import { SCAN_PILE_EXPORT_SLUG } from "@/lib/constants/scan-pile";
import type { CardExportRun } from "@/lib/interfaces/cards";

export function useScanPileExport(cards: ScanPileCard[]) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { data: billing } = useQuery(billingQueryOptions(useActiveOrgId()));
  const [isOpen, setIsOpen] = useState(false);
  const [combineDuplicates, setCombineDuplicates] = useState(true);
  const gameKeys = useMemo(() => scanPileGameKeys(cards), [cards]);
  const adapters = useExportAdapters(gameKeys);

  const runExport = useMutation({
    mutationFn: async ({ adapter }: CardExportRun) => {
      const request: ScanPileCsvExportRequest = {
        format: adapter.key,
        combineDuplicates,
        includesUnmatchedCards: billing?.featureFlags?.unmatchedExportCardsWarning === true,
        cards: scanPileExportCards(cards),
      };
      const { csv, unmatchedCards, missingCardCount } = await unwrap(
        apiPost<Result<ScanPileExportFile>>(`/api/cards${SCAN_PILE_EXPORT_PATH}`, request),
      );
      await shareCsv(csv, exportFilename(adapter, SCAN_PILE_EXPORT_SLUG));
      await warnAboutUnmatchedExportCards(adapter, unmatchedCards, SCAN_PILE_EXPORT_SLUG, t);
      return missingCardCount;
    },
    onSuccess: (missingCardCount) => {
      setIsOpen(false);
      if (missingCardCount > 0) {
        showToast({ message: t("scanPile.exportMissing", { count: missingCardCount }), tone: "destructive" });
      }
    },
  });

  return {
    isOffered: billing?.featureFlags?.scanPileExport === true && cards.length > 0,
    open: () => {
      runExport.reset();
      setIsOpen(true);
    },
    sheet: {
      visible: isOpen,
      adapters,
      loading: false,
      exporting: runExport.isPending,
      failed: runExport.isError,
      combineDuplicates,
      onCombineDuplicatesChange: setCombineDuplicates,
      cardCount: cards.length,
      asksForMarketplace: false,
      onExport: (run: CardExportRun) => runExport.mutate(run),
      onClose: () => setIsOpen(false),
    },
  };
}
