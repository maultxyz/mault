import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useMarkReadyToList } from "@/features/business/api/use-mark-ready-to-list";
import type { ListingCollectionRowsProps } from "@/lib/interfaces/business";

export function ListingCollectionRows({ collections, onOpenCollection, offersMarkAll = false }: ListingCollectionRowsProps) {
  const { t } = useTranslation();
  const { canMarkAll, isMarking, markAll } = useMarkReadyToList();
  return (
    <ListGroup>
      {collections.map((collection) => (
        <ListRow
          key={collection.guid}
          title={collection.name}
          subtitle={t("business.overview.listing.collectionCounts", {
            ready: collection.readyCardCount,
            notReady: collection.notReadyCardCount,
            listed: collection.listedCardCount,
          })}
          onPress={() => onOpenCollection(collection.guid)}
          rightIsInteractive
          right={
            offersMarkAll && canMarkAll && collection.notReadyCardCount > 0 ? (
              <Button
                size="sm"
                variant="secondary"
                label={t("business.readyToList.markAll")}
                accessibilityLabel={t("business.readyToList.markAllIn", { name: collection.name })}
                disabled={isMarking}
                onPress={() => markAll({ collectionGuid: collection.guid })}
              />
            ) : undefined
          }
        />
      ))}
    </ListGroup>
  );
}
