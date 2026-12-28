import { useBilling } from "@/features/billing/api/use-billing";
import { businessKeys } from "@/features/business/api/business";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { collectionCardsKeys } from "@/features/collections/api/collection-cards";
import { storageLocationKeys } from "@/features/storage/api/storage-locations";
import type { ExportListingPrompt, RunCardExport } from "@/lib/interfaces/cards";
import {
  exportMarketplaceChoices,
  type ExportAdapter,
  type MarketplaceKey,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

export function useExportListingPrompt(runExport: RunCardExport, cardCount: number): ExportListingPrompt {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const { billing } = useBilling();
  const queryClient = useQueryClient();
  const [adapter, setAdapter] = useState<ExportAdapter | null>(null);
  const [scanIds, setScanIds] = useState<string[]>();
  const [isOpen, setIsOpen] = useState(false);
  const choicesFor = (candidate: ExportAdapter) =>
    exportMarketplaceChoices(candidate, canListOnMarketplaces, billing?.featureFlags);

  const exportCards = async (listedOn: MarketplaceKey | null) => {
    setIsOpen(false);
    if (!adapter) return;
    await runExport(adapter, listedOn, scanIds);
    if (!listedOn) return;
    for (const queryKey of [collectionCardsKeys.root(), storageLocationKeys.root(), businessKeys.root()]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  };

  return {
    startExport: (selected, selectedScanIds) => {
      if (choicesFor(selected).length === 0) {
        void runExport(selected, undefined, selectedScanIds);
        return;
      }
      setAdapter(selected);
      setScanIds(selectedScanIds);
      setIsOpen(true);
    },
    dialog: {
      open: isOpen,
      onOpenChange: setIsOpen,
      marketplaces: adapter ? choicesFor(adapter) : [],
      suggestedMarketplace: adapter?.marketplace ?? null,
      cardCount: scanIds?.length ?? cardCount,
      onExport: (listedOn) => void exportCards(listedOn),
    },
  };
}
