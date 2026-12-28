import { SettingsSection } from "@/components/settings-section";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import { BusinessListingReadinessDialog } from "@/features/business/components/business-listing-readiness-dialog";
import { ManapoolListingCheckButton } from "@/features/integrations/components/manapool-listing-check-button";
import {
  BUSINESS_LISTINGS_VIEW,
  BUSINESS_OVERVIEW_PANEL_LINK_CLASS,
  LISTINGS_PATH,
} from "@/lib/constants/business";
import type { BusinessOverviewSectionProps } from "@/lib/interfaces/business";
import {
  MANAPOOL_MARKETPLACE_KEY,
  marketplaceByKey,
  MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
} from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function BusinessOverviewListedPanel({ overview }: BusinessOverviewSectionProps) {
  const { t, i18n } = useTranslation("business");
  const [isReadinessOpen, setIsReadinessOpen] = useState(false);
  const hasListingsPage = useBusinessStages().some(({ views }) =>
    views.includes(BUSINESS_LISTINGS_VIEW),
  );
  const { listingReadiness } = overview;
  const listed = (overview.marketplaceListings ?? []).filter(
    ({ listedCardCount }) => listedCardCount > 0,
  );

  return (
    <SettingsSection
      heading={t("overview.listed.title")}
      action={
        hasListingsPage ? (
          <Link to={LISTINGS_PATH} className={BUSINESS_OVERVIEW_PANEL_LINK_CLASS}>
            {t("stages.listings")}
          </Link>
        ) : listingReadiness && listingReadiness.collections.length > 0 ? (
          <button type="button" className={BUSINESS_OVERVIEW_PANEL_LINK_CLASS} onClick={() => setIsReadinessOpen(true)}>
            {t("overview.listing.heading")}
          </button>
        ) : undefined
      }
    >
      {listed.length === 0 && (
        <p className="text-sm text-foreground/70">{t("overview.listed.none")}</p>
      )}
      <dl className="flex flex-col divide-y">
        {listed.map(({ marketplace, listedCardCount, recentlyListedCardCount }) => (
          <div key={marketplace} className="flex items-start justify-between gap-3 py-1.5 first:pt-0">
            <dt className="flex min-w-0 flex-col text-sm font-medium">
              {marketplaceByKey(marketplace)?.name ?? marketplace}
              {recentlyListedCardCount > 0 && (
                <span className="text-xs font-normal text-foreground/70">
                  {t("overview.tiles.marketplaceRecentlyListed", {
                    count: recentlyListedCardCount,
                    hours: MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
                  })}
                </span>
              )}
            </dt>
            <dd className="flex shrink-0 flex-col items-end text-sm font-medium tabular-nums">
              {listedCardCount.toLocaleString(i18n.language)}
              {marketplace === MANAPOOL_MARKETPLACE_KEY && <ManapoolListingCheckButton />}
            </dd>
          </div>
        ))}
        {listingReadiness && (
          <div className="flex items-start justify-between gap-3 py-1.5 last:pb-0">
            <dt className="flex min-w-0 flex-col text-sm font-medium">
              {t("overview.tiles.readyToList")}
              <span className="text-xs font-normal text-foreground/70">
                {t("overview.tiles.notReadyToList", { count: listingReadiness.notReadyCardCount })}
              </span>
            </dt>
            <dd className="shrink-0 text-sm font-medium tabular-nums">
              {listingReadiness.readyCardCount.toLocaleString(i18n.language)}
            </dd>
          </div>
        )}
      </dl>
      {listingReadiness && !hasListingsPage && (
        <BusinessListingReadinessDialog
          listingReadiness={listingReadiness}
          open={isReadinessOpen}
          onOpenChange={setIsReadinessOpen}
        />
      )}
    </SettingsSection>
  );
}
