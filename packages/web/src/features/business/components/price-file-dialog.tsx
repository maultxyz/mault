import { Callout } from "@/components/callout";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useMarketplacePriceFile } from "@/features/business/api/use-marketplace-price-file";
import { downloadUnmatchedExportCards } from "@/features/cards/lib/export";
import { useOnOpen } from "@/hooks/use-on-open";
import type { PriceFileDialogProps } from "@/lib/interfaces/business";
import { marketplaceByKey, unmatchedExportCardCount, type MarketplaceKey } from "@magic-vault/shared";
import { IconAlertTriangle, IconDownload, IconFileCheck, IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PriceFileDialog({ marketplaces, open, onOpenChange }: PriceFileDialogProps) {
  const { t, i18n } = useTranslation("business");
  const { createFile, confirmSent } = useMarketplacePriceFile();
  const [chosen, setChosen] = useState<MarketplaceKey | null>(null);
  useOnOpen(open, () => {
    setChosen(null);
    createFile.reset();
    confirmSent.reset();
  });
  const file = createFile.data ?? null;
  const marketplaceKey = file?.marketplace ?? chosen ?? marketplaces[0]?.key;
  const marketplace = marketplaceByKey(marketplaceKey);
  if (!marketplace) return null;
  const copyCount = file?.copyCount ?? marketplaces.find(({ key }) => key === marketplace.key)?.copyCount ?? 0;
  const unmatchedCount = file ? unmatchedExportCardCount(file.unmatchedCards) : 0;
  const hasFile = !!file && file.copyCount > 0;
  const counted = (key: string, count: number) =>
    t(`priceFile.${key}`, {
      count,
      formattedCount: count.toLocaleString(i18n.language),
      marketplace: marketplace.name,
    });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {hasFile ? t("priceFile.downloadedTitle", { marketplace: marketplace.name }) : t("priceFile.title")}
          </DialogTitle>
          <DialogDescription>
            {hasFile ? t("priceFile.downloadedDescription") : t("priceFile.description")}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          {!file && marketplaces.length > 1 && (
            <ResponsiveSegmented
              label={t("priceFile.marketplace")}
              items={marketplaces.map(({ key, name }) => ({ key, label: name }))}
              value={marketplace.key}
              onChange={setChosen}
            />
          )}
          <p role="status" className="text-control font-medium">
            {counted(file ? (hasFile ? "inFile" : "nothingInFile") : "toSend", copyCount)}
          </p>
          {(!file || hasFile) && (
            <p className="text-control text-pretty">{t(`priceFile.how.${marketplace.key}`)}</p>
          )}
          {unmatchedCount > 0 && file && (
            <Callout
              variant="warning"
              icon={IconAlertTriangle}
              action={
                <Button
                  variant="outline"
                  onClick={() => downloadUnmatchedExportCards(file.unmatchedCards, marketplace.name)}
                >
                  <IconDownload />
                  {t("priceFile.downloadUnmatched")}
                </Button>
              }
            >
              {counted("unmatched", unmatchedCount)}
            </Callout>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {hasFile ? t("priceFile.notYet") : t("priceFile.close")}
          </Button>
          {hasFile ? (
            <Button
              disabled={confirmSent.isPending}
              onClick={() => confirmSent.mutate(file, { onSuccess: () => onOpenChange(false) })}
            >
              {confirmSent.isPending ? (
                <IconLoader2 className="animate-spin motion-reduce:animate-none" />
              ) : (
                <IconFileCheck />
              )}
              {t("priceFile.confirm")}
            </Button>
          ) : (
            !file && (
              <Button disabled={createFile.isPending} onClick={() => createFile.mutate(marketplace.key)}>
                {createFile.isPending ? (
                  <IconLoader2 className="animate-spin motion-reduce:animate-none" />
                ) : (
                  <IconDownload />
                )}
                {createFile.isPending ? t("priceFile.creating") : t("priceFile.download")}
              </Button>
            )
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
