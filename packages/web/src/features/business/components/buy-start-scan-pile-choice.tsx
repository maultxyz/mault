import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { BuyStartScanPileChoiceProps } from "@/lib/interfaces/business";
import { IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BuyStartScanPileChoice({
  pileCardCount,
  isStarting,
  onUseForIntake,
  onSaveToCollection,
  onCancel,
}: BuyStartScanPileChoiceProps) {
  const { t } = useTranslation("business");
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("intake.scanPile.title")}</DialogTitle>
        <DialogDescription>{t("intake.scanPile.message", { count: pileCardCount })}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel} disabled={isStarting}>
          {t("actions.cancel")}
        </Button>
        <Button variant="outline" onClick={onSaveToCollection} disabled={isStarting}>
          {t("intake.scanPile.save")}
        </Button>
        <Button onClick={onUseForIntake} disabled={isStarting}>
          {isStarting && <IconLoader2 className="animate-spin" />}
          {t("intake.scanPile.use")}
        </Button>
      </DialogFooter>
    </>
  );
}
