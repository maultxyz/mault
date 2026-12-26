import { IconBadge } from "@/components/icon-badge";
import { LoadErrorCallout } from "@/components/load-error-callout";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { shopCatalogsQueryOptions } from "@/features/business/api/shop-catalogs";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { BusinessOverviewRow } from "@/features/business/components/business-overview-row";
import {
  BUSINESS_OVERVIEW_ROW_CLASS,
  BUSINESS_OVERVIEW_SECTION_HEADING_CLASS,
  SHOP_CATALOGS_PATH,
} from "@/lib/constants/business";
import { collectionViewPath } from "@/lib/constants/collections";
import type { BusinessOverviewSetupProps } from "@/lib/interfaces/business";
import { IconBuildingStore, IconChevronRight, IconTag } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function BusinessOverviewSetup({ listingReadiness }: BusinessOverviewSetupProps) {
  const { t } = useTranslation("business");
  const { orgId, access } = useBusinessAccess();
  const canManageCatalogs = access?.canManageSettings ?? false;
  const shopCatalogs = useQuery({
    ...shopCatalogsQueryOptions(orgId),
    enabled: !!orgId && canManageCatalogs,
  });
  const [isListingDialogOpen, setIsListingDialogOpen] = useState(false);
  const listingCollections = listingReadiness?.collections ?? [];
  const catalogs = canManageCatalogs ? (shopCatalogs.data ?? []) : [];
  const catalogsFailed = canManageCatalogs && shopCatalogs.isError;
  if (listingCollections.length === 0 && catalogs.length === 0 && !catalogsFailed) return null;
  const listingSummary = listingReadiness
    ? t("overview.listing.collectionCounts", {
        ready: listingReadiness.readyCardCount,
        notReady: listingReadiness.notReadyCardCount,
        listed: listingCollections.reduce((sum, collection) => sum + collection.listedCardCount, 0),
      })
    : "";

  return (
    <section aria-labelledby="business-setup-heading" className="flex flex-col gap-2">
      <h2 id="business-setup-heading" className={BUSINESS_OVERVIEW_SECTION_HEADING_CLASS}>
        {t("overview.setup.heading")}
      </h2>
      {(listingCollections.length > 0 || catalogs.length > 0) && (
        <ul className="flex flex-col rounded-card border bg-card p-3">
          {listingCollections.length > 0 && (
            <li>
              <button
                type="button"
                onClick={() => setIsListingDialogOpen(true)}
                className={BUSINESS_OVERVIEW_ROW_CLASS}
              >
                <IconBadge aria-hidden size="compact">
                  <IconTag className="size-4" />
                </IconBadge>
                <span className="flex min-w-0 flex-1 flex-col text-left">
                  <span className="truncate text-sm font-medium">{t("overview.listing.heading")}</span>
                  <span className="text-xs text-foreground/70">{listingSummary}</span>
                </span>
                <IconChevronRight aria-hidden className="size-3.5 shrink-0 text-foreground/70" />
              </button>
            </li>
          )}
          {catalogs.length > 0 && (
            <BusinessOverviewRow
              to={SHOP_CATALOGS_PATH}
              icon={IconBuildingStore}
              title={t("views.catalogs")}
              description={t("overview.catalogs.summary", { count: catalogs.length })}
            />
          )}
        </ul>
      )}
      {catalogsFailed && (
        <LoadErrorCallout
          message={t("overview.catalogs.loadFailed")}
          onRetry={() => void shopCatalogs.refetch()}
        />
      )}
      <Dialog open={isListingDialogOpen} onOpenChange={setIsListingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("overview.listing.heading")}</DialogTitle>
            <DialogDescription>{t("overview.listing.description")}</DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col">
            {listingCollections.map((collection) => (
              <BusinessOverviewRow
                key={collection.guid}
                to={collectionViewPath(collection.guid)}
                icon={IconTag}
                title={collection.name}
                description={t("overview.listing.collectionCounts", {
                  ready: collection.readyCardCount,
                  notReady: collection.notReadyCardCount,
                  listed: collection.listedCardCount,
                })}
              />
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </section>
  );
}
