import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { downloadUnmatchedExportCards } from "@/features/cards/lib/export";
import {
  closeUnmatchedExportCards,
  usePendingUnmatchedExportCards,
} from "@/lib/unmatched-export-cards";
import { PRICE_SOURCE_EXPORT_LABELS, unmatchedExportCardCount } from "@magic-vault/shared";
import { IconDownload } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function UnmatchedExportCardsHost() {
  const { t } = useTranslation("common");
  const warning = usePendingUnmatchedExportCards();
  const cards = warning?.cards ?? [];
  const count = unmatchedExportCardCount(cards);
  const source = warning ? PRICE_SOURCE_EXPORT_LABELS[warning.source] : "";
  return (
    <Dialog
      open={warning?.isOpen === true}
      onOpenChange={(open) => {
        if (!open) closeUnmatchedExportCards();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("unmatchedExportCards.title", { count, source })}</DialogTitle>
          <DialogDescription>{t("unmatchedExportCards.description", { source })}</DialogDescription>
        </DialogHeader>
        <div
          role="region"
          aria-label={t("unmatchedExportCards.listLabel")}
          className="max-h-[50dvh] shrink-0 overflow-y-auto rounded-lg bg-foreground/6 px-3"
        >
          <ul className="divide-y divide-border">
            {cards.map((card) => (
              <li
                key={[card.name, card.setName, card.number, card.condition, card.finish, card.language].join("|")}
                className="flex items-start justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <p className="font-medium break-words">{card.name}</p>
                  <p className="text-xs text-foreground/70">
                    {[card.setName, card.number && `#${card.number}`, card.condition, card.finish, card.language]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="shrink-0">{t("unmatchedExportCards.quantity", { quantity: card.quantity })}</span>
              </li>
            ))}
          </ul>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              if (warning) downloadUnmatchedExportCards(warning.cards, warning.exportName);
            }}
          >
            <IconDownload />
            {t("unmatchedExportCards.downloadList")}
          </Button>
          <Button onClick={closeUnmatchedExportCards}>{t("unmatchedExportCards.done")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
