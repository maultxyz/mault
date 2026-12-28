import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { PublicCardDetailView } from "@/features/public-cards/components/public-card-detail";
import { PUBLIC_CARD_DETAIL_OVERLAY_CLASS } from "@/lib/constants/public-cards";
import type { PublicCardDetailOverlayProps } from "@/lib/interfaces/public-cards";
import { IconChevronLeft, IconChevronRight, IconX } from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

export function PublicCardDetailOverlay({
  source,
  scanId,
  cards,
  games,
  onOpenCard,
  onClose,
  copies,
}: PublicCardDetailOverlayProps) {
  const { t } = useTranslation("cards");
  const { t: tCommon } = useTranslation("common");
  const lastScanId = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!scanId) return;
    lastScanId.current = scanId;
    scrollRef.current?.scrollTo({ top: 0 });
  }, [scanId]);
  const index = cards.findIndex((entry) => entry.scanId === scanId);
  const shown = index >= 0 ? cards[index] : undefined;
  const previous = index > 0 ? cards[index - 1] : undefined;
  const next = index >= 0 ? cards[index + 1] : undefined;

  return (
    <Dialog
      open={scanId !== null}
      drawerOnMobile={false}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className={PUBLIC_CARD_DETAIL_OVERLAY_CLASS}
        finalFocus={() => {
          const tile = document.querySelector<HTMLElement>(
            `[data-shop-card="${CSS.escape(lastScanId.current ?? "")}"]`,
          );
          return tile?.offsetParent ? tile : true;
        }}
      >
        <DialogTitle className="sr-only" render={<p />}>
          {shown?.card.name ?? t("cardDetailPanel.details")}
        </DialogTitle>
        <div className="flex shrink-0 items-center gap-1.5 border-b px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          {shown && cards.length > 1 && (
            <>
              <Button
                variant="outline"
                size="icon"
                className="data-disabled:opacity-50"
                aria-label={t("publicBrowse.previousCard")}
                title={t("publicBrowse.previousCard")}
                disabled={!previous}
                focusableWhenDisabled
                onClick={() => previous && onOpenCard(previous.scanId)}
              >
                <IconChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="data-disabled:opacity-50"
                aria-label={t("publicBrowse.nextCard")}
                title={t("publicBrowse.nextCard")}
                disabled={!next}
                focusableWhenDisabled
                onClick={() => next && onOpenCard(next.scanId)}
              >
                <IconChevronRight />
              </Button>
              <p role="status" className="ml-1 text-xs text-foreground/70 tabular-nums">
                <span className="sr-only">{shown.card.name}, </span>
                {t("publicBrowse.cardPosition", { position: index + 1, total: cards.length })}
              </p>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto"
            aria-label={tCommon("a11y.close")}
            onClick={onClose}
          >
            <IconX />
          </Button>
        </div>
        <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {scanId && (
            <PublicCardDetailView
              source={source}
              scanId={scanId}
              games={games}
              preview={shown}
              isInOverlay
              copies={copies && { ...copies, onOpenCard }}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
