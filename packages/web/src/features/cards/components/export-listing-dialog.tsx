import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ExportListingDialogProps } from "@/lib/interfaces/cards";
import { useTranslation } from "react-i18next";

export function ExportListingDialog({
  open,
  onOpenChange,
  marketplaces,
  suggestedMarketplace,
  cardCount,
  onExport,
  drawerOnMobile,
}: ExportListingDialogProps) {
  const { t } = useTranslation("common");
  return (
    <Dialog open={open} onOpenChange={onOpenChange} drawerOnMobile={drawerOnMobile}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("exportListing.title")}</DialogTitle>
          <DialogDescription>{t("exportListing.description", { count: cardCount })}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          {marketplaces.map((marketplace) => (
            <Button
              key={marketplace.key}
              variant={marketplace.key === suggestedMarketplace ? "default" : "outline"}
              onClick={() => onExport(marketplace.key)}
            >
              {t("exportListing.yes", { marketplace: marketplace.name })}
            </Button>
          ))}
          <Button variant="outline" onClick={() => onExport(null)}>
            {t("exportListing.no")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
