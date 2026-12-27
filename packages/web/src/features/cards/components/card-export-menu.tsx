import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useExportListingPrompt } from "@/features/cards/api/use-export-listing-prompt";
import { useScanPhotoZip } from "@/features/cards/api/use-scan-photo-zip";
import { CardExportMenuItems } from "@/features/cards/components/card-export-menu-items";
import { ExportByRulesDialog } from "@/features/cards/components/export-by-rules-dialog";
import { ExportListingDialog } from "@/features/cards/components/export-listing-dialog";
import { useMoveRuleScope } from "@/features/storage/api/use-move-rule-scope";
import type { CardExportMenuProps } from "@/lib/interfaces/cards";
import { toast } from "@/lib/toast";
import { EXPORT_RULES_FLAG } from "@magic-vault/shared";
import { IconChevronDown, IconDownload, IconLoader2 } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CardExportMenu({
  adapters,
  cardCount,
  exportName,
  sourceCollectionGuids,
  loadScanIds,
  isExporting,
  label,
  exportingLabel,
  buttonVariant,
  buttonClassName,
  side,
  onExportCsv,
  onPhotoZipStarted,
  nestedDialogs = false,
}: CardExportMenuProps) {
  const { t } = useTranslation("common");
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const photoZip = useScanPhotoZip();
  const ruleScope = useMoveRuleScope(sourceCollectionGuids, EXPORT_RULES_FLAG);
  const listingPrompt = useExportListingPrompt(onExportCsv, cardCount);
  const isBusy = isExporting || photoZip.isStarting;
  const hasFormats = adapters.length > 0 || photoZip.isOffered;

  const exportPhotos = async (matchingScanIds?: string[]) => {
    try {
      const scanIds = matchingScanIds ?? (await loadScanIds());
      photoZip.startZip({ scanIds, name: exportName }, { onSuccess: onPhotoZipStarted });
    } catch (error) {
      console.error("Failed to load the cards for a photo ZIP:", error);
      toast.error(t("exportFormats.scanPhotosZipFailed"));
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant={buttonVariant}
              className={buttonClassName}
              disabled={isBusy || cardCount === 0 || !hasFormats}
            />
          }
        >
          {isBusy ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconDownload />}
          {isBusy ? exportingLabel : label}
          <IconChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" side={side}>
          <CardExportMenuItems
            adapters={adapters}
            offersPhotoZip={photoZip.isOffered}
            isPhotoZipLocked={photoZip.isPlanLocked}
            onExportCsv={(adapter) => listingPrompt.startExport(adapter)}
            onExportPhotos={() => void exportPhotos()}
          />
          {ruleScope && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setIsRulesOpen(true)}>
                {t("exportFormats.byRules")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {ruleScope && (
        <ExportByRulesDialog
          open={isRulesOpen}
          onOpenChange={setIsRulesOpen}
          scope={ruleScope}
          cardCount={cardCount}
          sourceCollectionGuids={sourceCollectionGuids}
          loadScanIds={loadScanIds}
          adapters={adapters}
          offersPhotoZip={photoZip.isOffered}
          isPhotoZipLocked={photoZip.isPlanLocked}
          onExportCsv={listingPrompt.startExport}
          onExportPhotos={(scanIds) => void exportPhotos(scanIds)}
        />
      )}
      <ExportListingDialog {...listingPrompt.dialog} drawerOnMobile={nestedDialogs ? false : undefined} />
    </>
  );
}
