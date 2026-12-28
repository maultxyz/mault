import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useIncludesUnmatchedExportCards,
  warnAboutUnmatchedExportCards,
} from "@/features/cards/api/use-unmatched-export-cards-warning";
import { downloadScanPileCsv } from "@/features/cards/lib/export";
import { useExportAdapters } from "@/features/csv-export-templates/api/use-export-adapters";
import { ExportFormatMenuItems } from "@/features/csv-export-templates/components/export-format-menu-items";
import { MOBILE_CIRCLE_BUTTON_CLASS } from "@/lib/constants/nav";
import type { ScanPileExportMenuProps } from "@/lib/interfaces/scanner";
import { toast } from "@/lib/toast";
import { scanPileExportCards, scanPileGameKeys, type ExportAdapter } from "@magic-vault/shared";
import { IconDownload, IconLoader2 } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function ScanPileExportMenu({ cards, disabled }: ScanPileExportMenuProps) {
  const { t } = useTranslation("scanner");
  const [combineDuplicates, setCombineDuplicates] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const gameKeys = useMemo(() => scanPileGameKeys(cards), [cards]);
  const adapters = useExportAdapters(gameKeys);
  const includesUnmatchedCards = useIncludesUnmatchedExportCards();

  const exportPile = async (adapter: ExportAdapter) => {
    const exportName = t("scanPile.title");
    setIsExporting(true);
    try {
      const { unmatchedCards, missingCardCount } = await downloadScanPileCsv(adapter, exportName, {
        combineDuplicates,
        includesUnmatchedCards,
        cards: scanPileExportCards(cards),
      });
      if (missingCardCount > 0) toast.warning(t("scanPile.exportMissing", { count: missingCardCount }));
      await warnAboutUnmatchedExportCards(adapter, unmatchedCards, exportName);
    } catch (error) {
      console.error("Failed to export the pile:", error);
      toast.error(t("scanPile.exportFailed"));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className={MOBILE_CIRCLE_BUTTON_CLASS}
            disabled={disabled || isExporting}
            aria-label={isExporting ? t("scanPile.exporting") : t("scanPile.export")}
          />
        }
      >
        {isExporting ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconDownload />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuCheckboxItem checked={combineDuplicates} onCheckedChange={setCombineDuplicates}>
          {t("scanPile.combineDuplicates")}
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <ExportFormatMenuItems adapters={adapters} onSelect={(adapter) => void exportPile(adapter)} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
