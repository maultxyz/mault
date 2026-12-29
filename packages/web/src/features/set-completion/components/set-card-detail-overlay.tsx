import { Button } from "@/components/ui/button";
import { DrawerTitle } from "@/components/ui/drawer";
import { CardDetailOverlay } from "@/features/cards/components/card-detail-overlay";
import { CardDetailViewModeMenu } from "@/features/cards/components/card-detail-view-mode-menu";
import { MobileCardDrawer } from "@/features/cards/components/mobile-card-drawer";
import { CatalogCardDetails } from "@/features/search/components/catalog-card-details";
import { useCardDetailViewMode } from "@/hooks/use-card-detail-view-mode";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { CARD_DETAIL_TOP_BAR_CLASS } from "@/lib/constants/cards";
import type { SetCardDetailContentProps, SetCardDetailOverlayProps } from "@/lib/interfaces/set-completion";
import { IconX } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

function SetCardDetailContent({ cardId, gameKey, onClose }: SetCardDetailContentProps) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();
  const [selectedCardId, setSelectedCardId] = useState(cardId);
  return (
    <CatalogCardDetails
      gameKey={gameKey}
      listedCardId={cardId}
      selectedCardId={selectedCardId}
      onSelectPrinting={(printing) => setSelectedCardId(printing.id)}
      titleTag="h2"
      renderTopBar={({ topBarTitle }) => (
        <div className={CARD_DETAIL_TOP_BAR_CLASS}>
          {!isMobile && <CardDetailViewModeMenu />}
          <div className="flex min-w-0 flex-1 items-center">{topBarTitle}</div>
          <Button
            size="icon"
            variant="ghost"
            className="shrink-0"
            onClick={onClose}
            aria-label={t("cardDetailPanel.backToList")}
          >
            <IconX />
          </Button>
        </div>
      )}
    />
  );
}

export function SetCardDetailOverlay({ card, gameKey, onClose }: SetCardDetailOverlayProps) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();
  const [viewMode] = useCardDetailViewMode();
  const title = card?.name || t("cardDetailPanel.cardDetailsFallback");
  const content = card && (
    <SetCardDetailContent key={card.cardId} cardId={card.cardId} gameKey={gameKey} onClose={onClose} />
  );

  if (isMobile) {
    return (
      <MobileCardDrawer open={!!card} onClose={onClose}>
        <div data-vaul-no-drag className="flex min-h-0 flex-1 flex-col">
          <DrawerTitle className="sr-only">{title}</DrawerTitle>
          {content}
        </div>
      </MobileCardDrawer>
    );
  }
  return (
    <CardDetailOverlay
      mode={viewMode === "modal" ? "modal" : "drawer"}
      open={!!card}
      title={title}
      onClose={onClose}
    >
      {content}
    </CardDetailOverlay>
  );
}
