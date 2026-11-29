import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { CardDetailOverlayContext } from "@/lib/card-detail-overlay-context";
import { CARD_DETAIL_OVERLAY_CLASSES } from "@/lib/constants/cards";
import type { CardDetailOverlayProps } from "@/lib/interfaces/cards";

export function CardDetailOverlay({ mode, open, title, onClose, children }: CardDetailOverlayProps) {
  return (
    <Dialog
      open={open}
      drawerOnMobile={false}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent showCloseButton={false} className={CARD_DETAIL_OVERLAY_CLASSES[mode]}>
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <CardDetailOverlayContext value>{open ? children : null}</CardDetailOverlayContext>
      </DialogContent>
    </Dialog>
  );
}
