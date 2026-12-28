import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  downloadStorageLocationCsv,
  type ExportAdapter,
} from "@/features/cards/lib/export";
import type { MarketplaceKey } from "@magic-vault/shared";
import { useExportListingPrompt } from "@/features/cards/api/use-export-listing-prompt";
import {
  useIncludesUnmatchedExportCards,
  warnAboutUnmatchedExportCards,
} from "@/features/cards/api/use-unmatched-export-cards-warning";
import { ExportListingDialog } from "@/features/cards/components/export-listing-dialog";
import { useExportAdapters } from "@/features/csv-export-templates/api/use-export-adapters";
import { ExportFormatMenuItems } from "@/features/csv-export-templates/components/export-format-menu-items";
import { storageLocationExportSummaryQueryOptions } from "@/features/storage/api/storage-locations";
import { useMarkStorageCardsDownloaded } from "@/features/storage/api/use-mark-storage-cards-downloaded";
import type { StorageExportMenuProps } from "@/lib/interfaces/storage";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_CIRCLE_BUTTON_CLASS } from "@/lib/constants/nav";
import { IconChevronDown, IconDownload, IconLoader2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function StorageExportMenu({ location }: StorageExportMenuProps) {
  const { t } = useTranslation("storage");
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const [combineDuplicates, setCombineDuplicates] = useState(true);
  const { data: summary } = useQuery(
    storageLocationExportSummaryQueryOptions(location.guid, open),
  );
  const markCardsDownloaded = useMarkStorageCardsDownloaded(location.guid);
  const [exporting, setExporting] = useState(false);

  const exportGameKeys = useMemo(() => summary?.gameKeys ?? [], [summary?.gameKeys]);
  const adapters = useExportAdapters(exportGameKeys);

  const includesUnmatchedCards = useIncludesUnmatchedExportCards();

  const handleExport = async (adapter: ExportAdapter, listedOn?: MarketplaceKey | null) => {
    if (!summary) return;
    setExporting(true);
    try {
      const unmatchedCards = await downloadStorageLocationCsv(location.guid, adapter, location.name, {
        combineDuplicates,
        listedOn,
        includesUnmatchedCards,
      });
      markCardsDownloaded(summary.scanIds);
      await warnAboutUnmatchedExportCards(adapter, unmatchedCards, location.name);
    } catch (err) {
      console.error("Failed to export storage location:", err);
      toast.error(t("export.failed"));
    } finally {
      setExporting(false);
    }
  };

  const exportListingPrompt = useExportListingPrompt(handleExport, summary?.scanIds.length ?? 0);

  return (
    <>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger
          render={
            <Button
              disabled={exporting}
              variant={isMobile ? "ghost" : "outline"}
              className={isMobile ? MOBILE_CIRCLE_BUTTON_CLASS : undefined}
              aria-label={isMobile ? (exporting ? t("export.exporting") : t("export.button")) : undefined}
            />
          }
        >
          {exporting ? (
            <IconLoader2 className="animate-spin motion-reduce:animate-none" />
          ) : (
            <IconDownload />
          )}
          {!isMobile && (
            <>
              {exporting ? t("export.exporting") : t("export.button")}
              <IconChevronDown />
            </>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuCheckboxItem
            checked={combineDuplicates}
            onCheckedChange={setCombineDuplicates}
          >
            {t("export.combineDuplicates")}
          </DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          {summary ? (
            <ExportFormatMenuItems adapters={adapters} onSelect={exportListingPrompt.startExport} />
          ) : (
            <DropdownMenuItem disabled>{t("export.loading")}</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ExportListingDialog {...exportListingPrompt.dialog} />
    </>
  );
}
