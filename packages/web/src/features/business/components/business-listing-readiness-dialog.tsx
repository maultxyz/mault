import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { listingCollectionPath } from "@/features/business/lib/business-overview";
import { BusinessOverviewRow } from "@/features/business/components/business-overview-row";
import { BUSINESS_OVERVIEW_LIST_CLASS } from "@/lib/constants/business";
import type { BusinessListingReadinessDialogProps } from "@/lib/interfaces/business";
import { IconTag } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BusinessListingReadinessDialog({
  listingReadiness,
  opensUnmarkedCards = false,
  open,
  onOpenChange,
}: BusinessListingReadinessDialogProps) {
  const { t } = useTranslation("business");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("overview.listing.heading")}</DialogTitle>
          <DialogDescription>{t("overview.listing.description")}</DialogDescription>
        </DialogHeader>
        <ul className={BUSINESS_OVERVIEW_LIST_CLASS}>
          {listingReadiness.collections.map((collection) => (
            <BusinessOverviewRow
              key={collection.guid}
              to={listingCollectionPath(
                collection,
                !opensUnmarkedCards && collection.readyCardCount > 0 ? "ready" : "notReady",
              )}
              icon={IconTag}
              stacksMeta
              title={collection.name}
              meta={t("overview.listing.collectionCounts", {
                ready: collection.readyCardCount,
                notReady: collection.notReadyCardCount,
                listed: collection.listedCardCount,
              })}
            />
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
