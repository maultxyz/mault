import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ExportByRulesForm } from "@/features/cards/components/export-by-rules-form";
import type { ExportByRulesDialogProps } from "@/lib/interfaces/cards";
import { useTranslation } from "react-i18next";

export function ExportByRulesDialog({ open, onOpenChange, ...form }: ExportByRulesDialogProps) {
  const { t } = useTranslation("storage");
  return (
    <Dialog open={open} onOpenChange={onOpenChange} drawerOnMobile={false} dismissible={false}>
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("exportRules.title")}</DialogTitle>
          <DialogDescription>{t("exportRules.description", { count: form.cardCount })}</DialogDescription>
        </DialogHeader>
        {open && <ExportByRulesForm {...form} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
