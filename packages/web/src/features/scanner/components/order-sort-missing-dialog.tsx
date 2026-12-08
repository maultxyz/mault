import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { OrderSortMissingDialogProps } from "@/lib/interfaces/scanner";
import { ORDER_SORT_MISSING_LINES_SHOWN_MAX } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function OrderSortMissingDialog({
  open,
  progress,
  onOpenChange,
}: OrderSortMissingDialogProps) {
  const { t } = useTranslation("scanner");
  const shownLines = progress.missingLines.slice(0, ORDER_SORT_MISSING_LINES_SHOWN_MAX);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("orderSortControl.missingTitle")}</DialogTitle>
          <DialogDescription>
            {t("orderSortControl.missingDescription", { count: progress.missingCount })}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-96">
          <ul className="flex flex-col divide-y divide-border">
            {shownLines.map(({ line, missing }) => (
              <li key={line.position} className="flex items-start gap-3 py-1.5 text-sm">
                <span className="w-10 shrink-0 text-foreground/70 tabular-nums">
                  {t("orderSortControl.linePosition", { position: line.position })}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{line.name}</span>
                  <span className="text-xs text-foreground/70">
                    {[line.setName, line.number, line.condition].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {t("orderSortControl.missingQuantity", { count: missing })}
                </span>
              </li>
            ))}
          </ul>
          {progress.missingLines.length > shownLines.length && (
            <p className="pt-2 text-xs text-foreground/70">
              {t("orderSortControl.moreMissing", {
                count: progress.missingLines.length - shownLines.length,
              })}
            </p>
          )}
        </ScrollArea>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("orderSortControl.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
