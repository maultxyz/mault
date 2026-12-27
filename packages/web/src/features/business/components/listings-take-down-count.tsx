import { focusListingsSection } from "@/features/business/lib/listings";
import { LISTINGS_COUNT_LINK_CLASS, LISTINGS_TAKE_DOWN_SECTION_ID } from "@/lib/constants/listings";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import type { TakeDownCountProps } from "@/lib/interfaces/listings";
import { marketplaceByKey } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function ListingsTakeDownCount({ status }: TakeDownCountProps) {
  const { t, i18n } = useTranslation("business");
  if (!status) return <span className="text-foreground/70">-</span>;
  const marketplace = marketplaceByKey(status.marketplace)?.name ?? status.marketplace;
  if (!status.syncsStock) {
    return (
      <Link
        to={SETTINGS_PATHS.marketplaces}
        aria-label={t("listings.stockSyncOffLabel", { marketplace })}
        className={LISTINGS_COUNT_LINK_CLASS}
      >
        {t("listings.stockSyncOff")}
      </Link>
    );
  }
  const formattedCount = status.pendingStockRemovalCount.toLocaleString(i18n.language);
  if (status.pendingStockRemovalCount === 0) {
    return <span className="text-foreground/70 tabular-nums">{formattedCount}</span>;
  }
  return (
    <button
      type="button"
      onClick={() => focusListingsSection(LISTINGS_TAKE_DOWN_SECTION_ID)}
      aria-label={t("listings.counts.takeDown", {
        count: status.pendingStockRemovalCount,
        formattedCount,
        marketplace,
      })}
      className={LISTINGS_COUNT_LINK_CLASS}
    >
      {formattedCount}
    </button>
  );
}
