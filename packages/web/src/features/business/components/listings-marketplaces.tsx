import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ListingCount } from "@/features/business/components/listings-count";
import { ListingsMarketplaceActions } from "@/features/business/components/listings-marketplace-actions";
import { ListingsTakeDownCount } from "@/features/business/components/listings-take-down-count";
import { MarketplaceActivityText } from "@/features/marketplaces/components/marketplace-activity-text";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { PRICING_UPDATES_PATH } from "@/lib/constants/business";
import { LISTINGS_MARKETPLACES_SECTION_ID, LISTINGS_SECTION_HEADING_CLASS } from "@/lib/constants/listings";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import type { ListingsMarketplacesProps, MarketplaceListingActionsProps } from "@/lib/interfaces/listings";
import { IconSettings } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function MarketplaceName({ row }: MarketplaceListingActionsProps) {
  const { t } = useTranslation("business");
  const isLinked = row.status?.isLinked;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className="text-sm font-medium">{row.marketplace.name}</span>
      {isLinked != null && (
        <Badge variant={isLinked ? "success" : "warning"}>
          {t(isLinked ? "listings.linked" : "listings.notLinked")}
        </Badge>
      )}
    </span>
  );
}

function MarketplaceHow({ row }: MarketplaceListingActionsProps) {
  const { t } = useTranslation("business");
  const isQuickListingOn = useFeatureFlag("quickListing");
  const listsReadyCards = isQuickListingOn && row.marketplace.integration.listing === "automatic";
  if (listsReadyCards) {
    return <span className="text-xs text-foreground/70">{t("readyToList.howAutomatic")}</span>;
  }
  return (
    <span className="text-xs text-foreground/70">
      {t(`listings.how.${row.marketplace.integration.listing}`, { marketplace: row.marketplace.name })}
    </span>
  );
}

function MarketplaceListedCount({ row }: MarketplaceListingActionsProps) {
  const { t, i18n } = useTranslation("business");
  return (
    <ListingCount
      count={row.listedCardCount}
      path={row.listedPath}
      label={t("listings.counts.listed", {
        count: row.listedCardCount,
        formattedCount: row.listedCardCount.toLocaleString(i18n.language),
        name: row.marketplace.name,
      })}
    />
  );
}

function MarketplaceRecentlyListed({ row }: MarketplaceListingActionsProps) {
  const { t, i18n } = useTranslation("business");
  if (row.recentlyListedCardCount === 0) return null;
  return (
    <span className="text-2xs text-foreground/70 tabular-nums">
      {t("listings.recentlyListed", {
        formattedCount: row.recentlyListedCardCount.toLocaleString(i18n.language),
      })}
    </span>
  );
}

function MarketplacePricesToSend({ row }: MarketplaceListingActionsProps) {
  const { t, i18n } = useTranslation("business");
  if (row.priceUpdateCount === null) return <span className="text-foreground/70">-</span>;
  return (
    <ListingCount
      count={row.priceUpdateCount}
      path={PRICING_UPDATES_PATH}
      label={t("listings.counts.pricesToSend", {
        count: row.priceUpdateCount,
        formattedCount: row.priceUpdateCount.toLocaleString(i18n.language),
        name: row.marketplace.name,
      })}
    />
  );
}

export function ListingsMarketplaces({ rows, showsActivity, showsPriceUpdates }: ListingsMarketplacesProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  return (
    <section aria-labelledby={LISTINGS_MARKETPLACES_SECTION_ID} className="flex flex-col gap-2">
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
        <h2 id={LISTINGS_MARKETPLACES_SECTION_ID} tabIndex={-1} className={LISTINGS_SECTION_HEADING_CLASS}>
          {t("listings.marketplaces.heading")}
        </h2>
        {showsActivity && (
          <Button variant="ghost" nativeButton={false} render={<Link to={SETTINGS_PATHS.marketplaces} />}>
            <IconSettings />
            {t("listings.marketplaces.settings")}
          </Button>
        )}
      </div>
      {isMobile ? (
        <ul className={MOBILE_LIST_CLASS}>
          {rows.map((row) => (
            <li key={row.marketplace.key} className="flex flex-col gap-2 py-3">
              <div className="flex flex-col gap-0.5">
                <MarketplaceName row={row} />
                <MarketplaceHow row={row} />
              </div>
              <dl className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm">
                <dt className="text-foreground/70">{t("listings.columns.listed")}</dt>
                <dd className="flex flex-col items-end">
                  <MarketplaceListedCount row={row} />
                  <MarketplaceRecentlyListed row={row} />
                </dd>
                {showsPriceUpdates && (
                  <>
                    <dt className="text-foreground/70">{t("listings.columns.pricesToSend")}</dt>
                    <dd className="text-right">
                      <MarketplacePricesToSend row={row} />
                    </dd>
                  </>
                )}
                {showsActivity && (
                  <>
                    <dt className="text-foreground/70">{t("listings.columns.takeDown")}</dt>
                    <dd className="text-right">
                      <ListingsTakeDownCount status={row.status} />
                    </dd>
                    <dt className="text-foreground/70">{t("listings.columns.lastListing")}</dt>
                    <dd className="text-right text-xs">
                      <MarketplaceActivityText activity={row.status?.activities.listing} />
                    </dd>
                    <dt className="text-foreground/70">{t("listings.columns.lastOrderImport")}</dt>
                    <dd className="text-right text-xs">
                      <MarketplaceActivityText activity={row.status?.activities.orderImport} />
                    </dd>
                  </>
                )}
              </dl>
              <ListingsMarketplaceActions row={row} />
            </li>
          ))}
        </ul>
      ) : (
        <Table aria-labelledby={LISTINGS_MARKETPLACES_SECTION_ID}>
          <TableHeader>
            <TableRow>
              <TableHead>{t("listings.columns.marketplace")}</TableHead>
              <TableHead className="text-right">{t("listings.columns.listed")}</TableHead>
              {showsPriceUpdates && (
                <TableHead className="text-right">{t("listings.columns.pricesToSend")}</TableHead>
              )}
              {showsActivity && (
                <>
                  <TableHead className="text-right">{t("listings.columns.takeDown")}</TableHead>
                  <TableHead>{t("listings.columns.lastListing")}</TableHead>
                  <TableHead>{t("listings.columns.lastOrderImport")}</TableHead>
                </>
              )}
              <TableHead>
                <span className="sr-only">{t("listings.columns.actions")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.marketplace.key}>
                <TableCell className="min-w-56 whitespace-normal">
                  <span className="flex max-w-96 flex-col">
                    <MarketplaceName row={row} />
                    <MarketplaceHow row={row} />
                  </span>
                </TableCell>
                <TableCell>
                  <span className="flex flex-col items-end">
                    <MarketplaceListedCount row={row} />
                    <MarketplaceRecentlyListed row={row} />
                  </span>
                </TableCell>
                {showsPriceUpdates && (
                  <TableCell className="text-right">
                    <MarketplacePricesToSend row={row} />
                  </TableCell>
                )}
                {showsActivity && (
                  <>
                    <TableCell className="text-right">
                      <ListingsTakeDownCount status={row.status} />
                    </TableCell>
                    <TableCell>
                      <MarketplaceActivityText activity={row.status?.activities.listing} />
                    </TableCell>
                    <TableCell>
                      <MarketplaceActivityText activity={row.status?.activities.orderImport} />
                    </TableCell>
                  </>
                )}
                <TableCell>
                  <ListingsMarketplaceActions row={row} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
