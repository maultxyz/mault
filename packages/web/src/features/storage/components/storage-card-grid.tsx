import { ScannedCardItem } from "@/features/cards/components/scanned-card-item";
import {
  CARD_GRID_DENSITY_CLASS,
  CARD_GRID_SELECTION_GROUP_CLASS,
} from "@/lib/constants/card-grid";
import { cn } from "@/lib/utils";
import type { SelectToggleOptions } from "@/lib/interfaces/cards";
import type {
  StorageCardGridProps,
  StorageCardGridTileProps,
} from "@/lib/interfaces/storage";
import type { StorageLocationSearchResult } from "@magic-vault/shared";
import { memo, useCallback, useLayoutEffect, useMemo, useRef } from "react";

import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";

const StorageCardGridTile = memo(function StorageCardGridTile({
  entry,
  isSelected,
  canListOnMarketplaces,
  onOpenCard,
  onToggleSelect,
}: StorageCardGridTileProps) {
  const storageLocation = useMemo(
    () => ({
      guid: entry.locationGuid,
      name: entry.locationName,
      position: entry.position,
      batchSize: entry.locationBatchSize,
    }),
    [entry.locationGuid, entry.locationName, entry.position, entry.locationBatchSize],
  );
  const open = useCallback(() => onOpenCard(entry), [onOpenCard, entry]);
  const toggleSelect = useCallback(
    (options: SelectToggleOptions) => onToggleSelect?.(entry, options),
    [onToggleSelect, entry],
  );
  return (
    <ScannedCardItem
      card={entry.card}
      onOpen={open}
      isSelected={isSelected}
      onToggleSelect={onToggleSelect ? toggleSelect : undefined}
      hasAlternatives={entry.hasAlternatives}
      lowConfidenceMatch={entry.lowConfidenceMatch}
      wasCorrected={entry.corrected}
      isReviewed={entry.reviewed}
      isFoil={entry.isFoil}
      foilType={entry.foilType ?? undefined}
      stamp={entry.stamp}
      condition={entry.condition}
      cardmarketCondition={entry.cardmarketCondition}
      language={entry.language}
      marketplaceListings={canListOnMarketplaces ? entry.marketplaceListings : undefined}
      isReadyToList={canListOnMarketplaces && entry.isReadyToList}
      storageLocation={storageLocation}
    />
  );
});

export function StorageCardGrid({
  entries,
  density,
  onOpenCard,
  isSelected,
  onToggleSelect,
}: StorageCardGridProps) {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const latestOpenCardRef = useRef(onOpenCard);
  const latestToggleSelectRef = useRef(onToggleSelect);
  useLayoutEffect(() => {
    latestOpenCardRef.current = onOpenCard;
    latestToggleSelectRef.current = onToggleSelect;
  });
  const openCard = useCallback(
    (entry: StorageLocationSearchResult) => latestOpenCardRef.current(entry),
    [],
  );
  const toggleSelect = useCallback(
    (entry: StorageLocationSearchResult, options: SelectToggleOptions) =>
      latestToggleSelectRef.current?.(entry, options),
    [],
  );
  return (
    <div className={cn("@container", CARD_GRID_SELECTION_GROUP_CLASS)}>
      <div className={CARD_GRID_DENSITY_CLASS[density]}>
        {entries.map((entry) => (
          <StorageCardGridTile
            key={entry.scanId}
            entry={entry}
            isSelected={isSelected?.(entry) ?? false}
            canListOnMarketplaces={canListOnMarketplaces}
            onOpenCard={openCard}
            onToggleSelect={onToggleSelect ? toggleSelect : undefined}
          />
        ))}
      </div>
    </div>
  );
}
