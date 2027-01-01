import { CardContextMenu } from "@/features/cards/components/card-context-menu";
import { ScannedCardItem } from "@/features/cards/components/scanned-card-item";
import type { ScannedCardGridTileProps } from "@/lib/interfaces/cards";
import { hasAlternativeMatches } from "@magic-vault/shared";
import { memo } from "react";

export const ScannedCardGridTile = memo(function ScannedCardGridTile({
  entry,
  isSelected,
  canListOnMarketplaces,
  showsRouteReasons,
  onOpenScan,
  onSelectScan,
}: ScannedCardGridTileProps) {
  const open = () => onOpenScan(entry.scanId);
  return (
    <CardContextMenu
      entry={entry}
      isSelected={isSelected}
      onOpen={open}
      onToggleSelect={() => onSelectScan(entry.scanId, { shiftKey: false })}
    >
      <ScannedCardItem
        card={entry.card}
        scannedAt={entry.scannedAt}
        onOpen={open}
        binNumber={entry.isBinEmptied ? undefined : entry.binNumber}
        isSelected={isSelected}
        onToggleSelect={(options) => onSelectScan(entry.scanId, options)}
        hasAlternatives={hasAlternativeMatches(entry)}
        lowConfidenceMatch={entry.lowConfidenceMatch}
        wasCorrected={entry.corrected}
        isReviewed={entry.reviewed}
        storageLocation={entry.storageLocation}
        isFoil={entry.isFoil}
        foilType={entry.foilType}
        stamp={entry.stamp}
        condition={entry.condition}
        cardmarketCondition={entry.cardmarketCondition}
        language={entry.language}
        marketplaceListings={canListOnMarketplaces ? entry.marketplaceListings : undefined}
        isReadyToList={canListOnMarketplaces && entry.isReadyToList}
        quantity={entry.quantity}
        scanIds={entry.scanIds}
        routeReason={
          showsRouteReasons && !entry.isBinEmptied ? entry.routeReason : undefined
        }
      />
    </CardContextMenu>
  );
});
