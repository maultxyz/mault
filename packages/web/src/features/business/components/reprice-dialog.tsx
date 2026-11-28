import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RepricePreview } from "@/features/business/components/reprice-preview";
import type { RepriceDialogProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function RepriceDialog({ open, onOpenChange, scope }: RepriceDialogProps) {
  const { t } = useTranslation("business");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("reprice.title")}</DialogTitle>
          <DialogDescription>{t("reprice.description")}</DialogDescription>
        </DialogHeader>
        {open && <RepricePreview scope={scope} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
