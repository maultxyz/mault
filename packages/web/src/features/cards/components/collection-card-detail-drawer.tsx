import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { CardDetailScopeContext } from "@/features/cards/api/use-card-detail-scope";
import { CardDetailPanel } from "@/features/cards/components/card-detail-panel";
import { CardDetailPanelSkeleton } from "@/features/cards/components/card-detail-panel-skeleton";
import { collectionCardPositionQueryOptions } from "@/features/collections/api/collection-cards";
import { useCollectionCardActions } from "@/features/collections/api/use-collection-card-actions";
import { useCollections } from "@/features/collections/api/use-collections";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import type {
  CollectionCardDetailBodyProps,
  CollectionCardDetailDrawerProps,
} from "@/lib/interfaces/cards";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

function CollectionCardDetailBody({
  collectionGuid,
  scanId,
  missingCardMessage,
  onClose,
}: CollectionCardDetailBodyProps) {
  const { t } = useTranslation("cards");
  const { collections } = useCollections();
  const collection = collections.find((candidate) => candidate.guid === collectionGuid) ?? null;
  const actions = useCollectionCardActions(collectionGuid);
  const { data: position, isPending } = useQuery(
    collectionCardPositionQueryOptions(collectionGuid, scanId, ALL_CARDS_QUERY),
  );
  const entry = position?.entry.scanId === scanId ? position.entry : null;

  if (!entry) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <DrawerTitle className="sr-only">{t("cardDetailPanel.cardDetailsFallback")}</DrawerTitle>
        {isPending ? (
          <CardDetailPanelSkeleton />
        ) : (
          <p role="status" className="p-4 text-sm text-foreground/70">
            {missingCardMessage}
          </p>
        )}
      </div>
    );
  }

  return (
    <div data-vaul-no-drag className="flex min-h-0 flex-1 flex-col">
      <DrawerTitle className="sr-only">{entry.card.name}</DrawerTitle>
      <CardDetailScopeContext value={{ collection, actions }}>
        <CardDetailPanel
          scanId={entry.scanId}
          currentCard={entry.card}
          alternativeMatches={entry.alternativeMatches}
          lowConfidenceMatch={entry.lowConfidenceMatch}
          wasCorrected={entry.corrected}
          isReviewed={entry.reviewed}
          isAutoReviewed={entry.autoReviewed}
          isDownloaded={entry.isDownloaded}
          storageLocation={entry.storageLocation}
          isFoil={entry.isFoil}
          foilType={entry.foilType}
          stamp={entry.stamp}
          condition={entry.condition}
          language={entry.language}
          binNumber={entry.binNumber}
          copyIndex={position?.copyIndex ?? -1}
          copyCount={position?.copyCount ?? 1}
          startsWithOcrRegionsHidden
          onClose={onClose}
        />
      </CardDetailScopeContext>
    </div>
  );
}

export function CollectionCardDetailDrawer({
  card,
  missingCardMessage,
  onClose,
}: CollectionCardDetailDrawerProps) {
  const { t } = useTranslation("cards");
  return (
    <Drawer
      open={!!card}
      direction="right"
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-5xl">
          {card ? (
            <CollectionCardDetailBody
              key={card.scanId}
              collectionGuid={card.collectionGuid}
              scanId={card.scanId}
              missingCardMessage={missingCardMessage}
              onClose={onClose}
            />
          ) : (
            <DrawerTitle className="sr-only">{t("cardDetailPanel.cardDetailsFallback")}</DrawerTitle>
          )}
      </DrawerContent>
    </Drawer>
  );
}
