import { CardDetailScopeContext } from "@/features/cards/api/use-card-detail-scope";
import { CardDetailOverlay } from "@/features/cards/components/card-detail-overlay";
import { CardDetailPanel } from "@/features/cards/components/card-detail-panel";
import { CardDetailPanelSkeleton } from "@/features/cards/components/card-detail-panel-skeleton";
import { collectionCardPositionQueryOptions } from "@/features/collections/api/collection-cards";
import { useCollectionCardActions } from "@/features/collections/api/use-collection-card-actions";
import { useCollections } from "@/features/collections/api/use-collections";
import { useCardDetailViewMode } from "@/hooks/use-card-detail-view-mode";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import { collectionCardPath } from "@/lib/constants/scanner";
import type {
  CollectionCardDetailBodyProps,
  CollectionCardDetailDrawerProps,
} from "@/lib/interfaces/cards";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

function CollectionCardDetailBody({
  collectionGuid,
  scanId,
  missingCardMessage,
  onClose,
}: CollectionCardDetailBodyProps) {
  const { collections } = useCollections();
  const collection = collections.find((candidate) => candidate.guid === collectionGuid) ?? null;
  const actions = useCollectionCardActions(collectionGuid);
  const { data: position, isPending } = useQuery(
    collectionCardPositionQueryOptions(collectionGuid, scanId, ALL_CARDS_QUERY),
  );
  const entry = position?.entry.scanId === scanId ? position.entry : null;
  const detailScope = useMemo(() => ({ collection, actions }), [collection, actions]);

  if (!entry) {
    return isPending ? (
      <CardDetailPanelSkeleton />
    ) : (
      <p role="status" className="p-4 text-sm text-foreground/70">
        {missingCardMessage}
      </p>
    );
  }

  return (
    <CardDetailScopeContext value={detailScope}>
      <CardDetailPanel
        scanId={entry.scanId}
        currentCard={entry.card}
        alternativeMatches={entry.alternativeMatches}
        alternativeMatchCount={entry.alternativeMatchCount}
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
        cardmarketCondition={entry.cardmarketCondition}
        language={entry.language}
        binNumber={entry.binNumber}
        isBinEmptied={entry.isBinEmptied}
        routeReason={entry.routeReason}
        copyIndex={position?.copyIndex ?? -1}
        copyCount={position?.copyCount ?? 1}
        startsWithOcrRegionsHidden
        onClose={onClose}
      />
    </CardDetailScopeContext>
  );
}

export function CollectionCardDetailDrawer({
  card,
  missingCardMessage,
  onClose,
}: CollectionCardDetailDrawerProps) {
  const { t } = useTranslation("cards");
  const navigate = useNavigate();
  const [mode] = useCardDetailViewMode();

  useEffect(() => {
    if (!card || mode !== "page") return;
    onClose();
    navigate(collectionCardPath(card.collectionGuid, card.scanId));
  }, [card, mode, navigate, onClose]);

  return (
    <CardDetailOverlay
      mode={mode === "modal" ? "modal" : "drawer"}
      open={!!card && mode !== "page"}
      title={t("cardDetailPanel.cardDetailsFallback")}
      onClose={onClose}
    >
      {card ? (
        <CollectionCardDetailBody
          key={card.scanId}
          collectionGuid={card.collectionGuid}
          scanId={card.scanId}
          missingCardMessage={missingCardMessage}
          onClose={onClose}
        />
      ) : null}
    </CardDetailOverlay>
  );
}
