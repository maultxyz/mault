import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  useIncludesUnmatchedExportCards,
  warnAboutUnmatchedExportCards,
} from "@/features/cards/api/use-unmatched-export-cards-warning";
import { CardExportMenu } from "@/features/cards/components/card-export-menu";
import { downloadCollectionCsv, type ExportAdapter } from "@/features/cards/lib/export";
import { collectionCardsCountQueryOptions, loadCollectionCardIds } from "@/features/collections/api/collection-cards";
import { useMarkCardsDownloaded } from "@/features/collections/api/use-mark-cards-downloaded";
import { useExportAdapters } from "@/features/csv-export-templates/api/use-export-adapters";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import type { CollectionExportDialogProps } from "@/lib/interfaces/cards";
import { toast } from "@/lib/toast";
import type { MarketplaceKey } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function CollectionExportDialog({ open, onOpenChange, collection }: CollectionExportDialogProps) {
  const { t } = useTranslation("cards");
  const { guid, name } = collection;
  const gameKey = collection.game?.key;
  const [combineDuplicates, setCombineDuplicates] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const { data: count } = useQuery({
    ...collectionCardsCountQueryOptions(guid, ALL_CARDS_QUERY),
    enabled: open,
  });
  const cardCount = count?.totalCount ?? 0;
  const adapters = useExportAdapters(useMemo(() => [gameKey], [gameKey]));
  const sourceCollectionGuids = useMemo(() => [guid], [guid]);
  const includesUnmatchedCards = useIncludesUnmatchedExportCards();
  const markCardsDownloaded = useMarkCardsDownloaded(guid);
  const loadScanIds = () => loadCollectionCardIds(guid, ALL_CARDS_QUERY);

  const exportCsv = async (
    adapter: ExportAdapter,
    listedOn?: MarketplaceKey | null,
    matchingScanIds?: string[],
  ) => {
    setIsExporting(true);
    try {
      const scanIds = matchingScanIds ?? (await loadScanIds());
      const unmatchedCards = await downloadCollectionCsv(guid, adapter, name, {
        scanIds,
        combineDuplicates,
        listedOn,
        includesUnmatchedCards,
      });
      onOpenChange(false);
      markCardsDownloaded(scanIds);
      await warnAboutUnmatchedExportCards(adapter, unmatchedCards, name);
    } catch (error) {
      console.error("Failed to export a collection:", error);
      toast.error(t("sessionSummaryDialog.downloadFailed"));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} drawerOnMobile={false}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("sessionSummaryDialog.title")}</DialogTitle>
          <DialogDescription>{name}</DialogDescription>
        </DialogHeader>
        <label className="flex min-h-11 items-center justify-between gap-1.5 text-sm">
          {t("sessionSummaryDialog.combineDuplicates")}
          <Switch
            aria-label={t("sessionSummaryDialog.combineDuplicates")}
            checked={combineDuplicates}
            onCheckedChange={setCombineDuplicates}
          />
        </label>
        <CardExportMenu
          adapters={adapters}
          cardCount={cardCount}
          exportName={name}
          sourceCollectionGuids={sourceCollectionGuids}
          loadScanIds={loadScanIds}
          isExporting={isExporting}
          label={t("sessionSummaryDialog.download", { count: cardCount })}
          exportingLabel={t("sessionSummaryDialog.exporting")}
          buttonClassName="w-full"
          onExportCsv={exportCsv}
          onPhotoZipStarted={() => onOpenChange(false)}
          nestedDialogs
        />
      </DialogContent>
    </Dialog>
  );
}
