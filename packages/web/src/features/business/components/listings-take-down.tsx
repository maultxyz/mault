import { MarketplaceStockChanges } from "@/features/marketplaces/components/marketplace-stock-changes";
import { LISTINGS_SECTION_HEADING_CLASS, LISTINGS_TAKE_DOWN_SECTION_ID } from "@/lib/constants/listings";
import type { ListingsTakeDownProps } from "@/lib/interfaces/listings";
import { useTranslation } from "react-i18next";

export function ListingsTakeDown({ statuses, canManage }: ListingsTakeDownProps) {
  const { t } = useTranslation("business");
  return (
    <section aria-labelledby={LISTINGS_TAKE_DOWN_SECTION_ID} className="flex flex-col gap-2">
      <h2 id={LISTINGS_TAKE_DOWN_SECTION_ID} tabIndex={-1} className={LISTINGS_SECTION_HEADING_CLASS}>
        {t("listings.takeDown.heading")}
      </h2>
      <div className="flex flex-col divide-y divide-border rounded-card border bg-card">
        {statuses.map((status) => (
          <div key={status.marketplace} className="p-3 md:p-2.5">
            <MarketplaceStockChanges status={status} canManage={canManage} />
          </div>
        ))}
      </div>
    </section>
  );
}
