import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { marketplacePriceUpdatesQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useUpdateMarketplacePrices } from "@/features/business/api/use-update-marketplace-prices";
import { PricingReviewList } from "@/features/business/components/pricing-review-list";
import { marketplaceByKey } from "@magic-vault/shared";
import { IconCircleCheck, IconLoader2, IconRefresh } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function PricingReviewUpdates() {
  const { t } = useTranslation("business");
  const { orgId } = useBusinessAccess();
  const { data, isError, refetch } = useQuery(marketplacePriceUpdatesQueryOptions(orgId, true));
  const updatePrices = useUpdateMarketplacePrices();
  const marketplaces = (data?.counts ?? []).flatMap((count) => {
    const marketplace = marketplaceByKey(count.marketplace);
    return marketplace ? [marketplace] : [];
  });
  const isAutomatic = (marketplace: (typeof marketplaces)[number]) =>
    marketplace.integration.priceUpdates === "automatic";
  const hiddenCount = data ? data.totalUpdateCount - data.updates.length : 0;

  return (
    <PricingReviewList
      heading={t("pricingWorkspace.views.updates")}
      description={t("priceUpdates.description")}
      toolbar={
        marketplaces.some(isAutomatic) && (
          <Button disabled={updatePrices.isPending} onClick={() => updatePrices.mutate()}>
            {updatePrices.isPending ? (
              <IconLoader2 className="animate-spin motion-reduce:animate-none" />
            ) : (
              <IconRefresh />
            )}
            {updatePrices.isPending ? t("priceUpdates.updating") : t("priceUpdates.update")}
          </Button>
        )
      }
      previousLabel={t("pricingWorkspace.updates.sentPrice")}
      nextLabel={t("pricingWorkspace.updates.newPrice")}
      detailLabel={t("pricingWorkspace.updates.marketplace")}
      rows={
        data?.updates.flatMap((update) =>
          update.changes.map((change) => ({
            key: `${update.scanIds[0]}:${change.marketplace}`,
            cardName: update.name,
            setName: update.setName,
            collectorNumber: update.collectorNumber,
            isFoil: update.isFoil,
            condition: update.condition,
            copyCount: update.scanIds.length,
            previousPrice: change.sentPrice,
            nextPrice: change.price,
            currency: data.currency,
            detail: marketplaceByKey(change.marketplace)?.name,
            card: { collectionGuid: update.collectionGuid, scanId: update.scanIds[0] },
          })),
        ) ?? null
      }
      isError={isError}
      onRetry={() => void refetch()}
      emptyIcon={IconCircleCheck}
      emptyTitle={t("priceUpdates.emptyTitle")}
      emptyDescription={t("priceUpdates.emptyDescription")}
    >
      {marketplaces
        .filter((marketplace) => !isAutomatic(marketplace))
        .map((marketplace) => (
          <Callout key={marketplace.key} variant="info">
            {t(
              marketplace.integration.priceUpdates === "csvExport"
                ? "priceUpdates.csvExportHint"
                : "priceUpdates.pricingToolHint",
              { marketplace: marketplace.name },
            )}
          </Callout>
        ))}
      {hiddenCount > 0 && (
        <p className="text-xs text-foreground/70">{t("priceUpdates.moreCards", { count: hiddenCount })}</p>
      )}
    </PricingReviewList>
  );
}
