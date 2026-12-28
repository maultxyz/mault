import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import type { ListingCollectionRowsProps } from "@/lib/interfaces/business";

export function ListingCollectionRows({ collections, onOpenCollection }: ListingCollectionRowsProps) {
  const { t } = useTranslation();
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
        />
      ))}
    </ListGroup>
  );
}
