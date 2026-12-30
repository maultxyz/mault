import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui/sheet";
import { ListingCollectionRows } from "@/features/business/components/listing-collection-rows";
import type { CardsToListSheetProps } from "@/lib/interfaces/business";

export function CardsToListSheet({ collections, visible, onClose, onOpenCollection }: CardsToListSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t("business.overview.listing.heading")}
      description={t("business.overview.listing.description")}
    >
      <ListingCollectionRows
        collections={collections}
        onOpenCollection={(guid) => {
          onClose();
          if (onOpenCollection) onOpenCollection(guid);
          else router.push({ pathname: "/collection/[guid]", params: { guid } });
        }}
      />
    </Sheet>
  );
}
