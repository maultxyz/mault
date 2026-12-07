import { ScannedCardItem } from "@/features/cards/components/scanned-card-item";
import {
  CARD_GRID_DENSITY_CLASS,
  CARD_GRID_SELECTION_GROUP_CLASS,
} from "@/lib/constants/card-grid";
import { cn } from "@/lib/utils";
import type { StorageCardGridProps } from "@/lib/interfaces/storage";

import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";

export function StorageCardGrid({
  entries,
  density,
  onOpenCard,
  isSelected,
  onToggleSelect,
}: StorageCardGridProps) {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  return (
    <div className={cn("@container", CARD_GRID_SELECTION_GROUP_CLASS)}>
      <div className={CARD_GRID_DENSITY_CLASS[density]}>
        {entries.map((entry) => (
          <ScannedCardItem
            key={entry.scanId}
            card={entry.card}
            onOpen={() => onOpenCard(entry)}
            isSelected={isSelected?.(entry)}
            onToggleSelect={
              onToggleSelect
                ? (options) => onToggleSelect(entry, options)
                : undefined
            }
            hasAlternatives={entry.hasAlternatives}
            lowConfidenceMatch={entry.lowConfidenceMatch}
            wasCorrected={entry.corrected}
            isReviewed={entry.reviewed}
            isFoil={entry.isFoil}
            foilType={entry.foilType ?? undefined}
            condition={entry.condition}
            language={entry.language}
            marketplaceListings={canListOnMarketplaces ? entry.marketplaceListings : undefined}
            isReadyToList={canListOnMarketplaces && entry.isReadyToList}
            storageLocation={{
              guid: entry.locationGuid,
              name: entry.locationName,
              position: entry.position,
              batchSize: entry.locationBatchSize,
            }}
          />
        ))}
      </div>
    </div>
  );
}
