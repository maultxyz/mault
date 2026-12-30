import { Button } from "@/components/ui/button";
import { businessOverviewQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useMarkReadyToList } from "@/features/business/api/use-mark-ready-to-list";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { BusinessListingReadinessDialog } from "@/features/business/components/business-listing-readiness-dialog";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { MarkReadyToListButton } from "@/features/business/components/mark-ready-to-list-button";
import { listingCollectionPath } from "@/features/business/lib/business-overview";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { collectionsWithUnmarkedCards } from "@magic-vault/shared";
import { IconTagStarred } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ReadyToListNotice() {
  const { t, i18n } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const { canMarkAll } = useMarkReadyToList();
  const [isChoosingCollection, setIsChoosingCollection] = useState(false);
  const { data: overview } = useQuery({
    ...businessOverviewQueryOptions(orgId),
    enabled: !!orgId && canListOnMarketplaces && access?.canManageListings === true,
  });
  const listingReadiness = overview?.listingReadiness;
  if (!listingReadiness || listingReadiness.notReadyCardCount === 0) return null;
  const collections = collectionsWithUnmarkedCards(listingReadiness.collections);
  const [firstCollection] = collections;
  if (!firstCollection) return null;
  const hasOneCollection = collections.length === 1;
  const actionLabel = t("pricingPage.readyToList.action");
  return (
    <>
      <BusinessNextStep
        icon={IconTagStarred}
        title={t("pricingPage.readyToList.title", {
          count: listingReadiness.notReadyCardCount,
          formattedCount: listingReadiness.notReadyCardCount.toLocaleString(i18n.language),
        })}
        description={
          canMarkAll
            ? t("readyToList.description")
            : t(isMobile ? "pricingPage.readyToList.phoneDescription" : "pricingPage.readyToList.description")
        }
        to={hasOneCollection ? listingCollectionPath(firstCollection, "notReady") : undefined}
        actionLabel={actionLabel}
        actions={
          <>
            <MarkReadyToListButton scope={{}} variant="default" />
            {!hasOneCollection && (
              <Button variant="outline" onClick={() => setIsChoosingCollection(true)}>
                {actionLabel}
              </Button>
            )}
          </>
        }
      />
      {!hasOneCollection && (
        <BusinessListingReadinessDialog
          listingReadiness={{ ...listingReadiness, collections }}
          opensUnmarkedCards
          open={isChoosingCollection}
          onOpenChange={setIsChoosingCollection}
        />
      )}
    </>
  );
}
