import { Button } from "@/components/ui/button";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useUnmatchedView } from "@/features/scanner/api/use-unmatched-view";
import { useTranslation } from "react-i18next";

export function ScanStatsUnmatchedRow() {
  const { t } = useTranslation("scanner");
  const { unmatchedCount } = useScannedCards();
  const unmatchedView = useUnmatchedView();
  if (unmatchedCount === 0) return null;
  const viewAllLabel = t("unmatchedCardsPanel.viewAll", {
    count: unmatchedCount,
  });
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border p-3 first:border-t-0">
      <p className="text-xs text-foreground/70">{t("scanStats.unmatched")}</p>
      <Button
        variant="secondary"
        aria-label={viewAllLabel}
        title={viewAllLabel}
        onClick={() => unmatchedView.open(null)}
      >
        {unmatchedCount}
      </Button>
    </div>
  );
}
