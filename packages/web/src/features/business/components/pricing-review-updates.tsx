import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { marketplacePriceUpdatesQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-stages";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { useUpdateMarketplacePrices } from "@/features/business/api/use-update-marketplace-prices";
import { PriceFileDialog } from "@/features/business/components/price-file-dialog";
import { PricingReviewList } from "@/features/business/components/pricing-review-list";
import { priceUpdateHintKey } from "@/features/business/lib/price-update-hint";
import { LISTINGS_PATH } from "@/lib/constants/business";
import { formatCompactNumber, marketplaceByKey } from "@magic-vault/shared";
import { IconCircleCheck, IconFileExport, IconLoader2, IconRefresh } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PricingReviewUpdates() {
  const { t, i18n } = useTranslation("business");
  const { orgId, access } = useBusinessAccess();
  const canManage = access?.canManageListings ?? false;
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const [search, setSearch] = useState("");
  const [isPriceFileOpen, setIsPriceFileOpen] = useState(false);
  const { data, isError, refetch } = useQuery(marketplacePriceUpdatesQueryOptions(orgId, canManage));
  const updatePrices = useUpdateMarketplacePrices();

  if (access && !canManage) return <Callout variant="info">{t("settings.managersOnly")}</Callout>;

  const marketplaces = (data?.counts ?? []).flatMap((count) => {
    const marketplace = marketplaceByKey(count.marketplace);
    return marketplace ? [{ ...marketplace, copyCount: count.copyCount }] : [];
  });
  const isAutomatic = ({ integration }: (typeof marketplaces)[number]) =>
    integration.priceUpdates === "automatic";
  const sentByHand = marketplaces.filter((marketplace) => !isAutomatic(marketplace));
  const hiddenCount = data ? data.totalUpdateCount - data.updates.length : 0;
  const searchedName = search.trim().toLowerCase();

  return (
    <PricingReviewList
      heading={t("pricingWorkspace.views.updates")}
      description={
        marketplaces.length > 0
          ? t("priceUpdates.copiesToSend", {
              marketplaces: marketplaces
                .map(({ name, copyCount }) => `${name} ${formatCompactNumber(copyCount, i18n.language)}`)
                .join(" · "),
            })
          : t("priceUpdates.description")
      }
      count={data?.totalUpdateCount}
      search={search}
      onSearch={setSearch}
      actions={
        <>
          {isWorkflowEnabled && canListOnMarketplaces && (
            <Button variant="outline" nativeButton={false} role="link" render={<Link to={LISTINGS_PATH} />}>
              {t("pricingWorkspace.next.openListings")}
            </Button>
          )}
          {isWorkflowEnabled && marketplaces.length > 0 && (
            <Button variant="outline" onClick={() => setIsPriceFileOpen(true)}>
              <IconFileExport />
              {t("priceFile.open")}
            </Button>
          )}
          {marketplaces.some(isAutomatic) && (
            <Button
              variant="outline"
              disabled={updatePrices.isPending}
              onClick={() => updatePrices.mutate()}
            >
              {updatePrices.isPending ? (
                <IconLoader2 className="animate-spin motion-reduce:animate-none" />
              ) : (
                <IconRefresh />
              )}
              {updatePrices.isPending ? t("priceUpdates.updating") : t("priceUpdates.update")}
            </Button>
          )}
        </>
      }
      notice={
        sentByHand.length > 0 && (
          <Callout variant="info">
            {sentByHand.map((marketplace) => (
              <p key={marketplace.key}>
                {t(priceUpdateHintKey(marketplace.integration.priceUpdates, isWorkflowEnabled), {
                  marketplace: marketplace.name,
                })}
              </p>
            ))}
          </Callout>
        )
      }
      previousLabel={t("pricingWorkspace.updates.sentPrice")}
      nextLabel={t("pricingWorkspace.updates.newPrice")}
      detailLabel={t("pricingWorkspace.updates.marketplace")}
      rows={
        data?.updates
          .filter((update) => update.name.toLowerCase().includes(searchedName))
          .flatMap((update) =>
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
      <PriceFileDialog marketplaces={marketplaces} open={isPriceFileOpen} onOpenChange={setIsPriceFileOpen} />
      {hiddenCount > 0 && (
        <p className="text-xs text-foreground/70">{t("priceUpdates.moreCards", { count: hiddenCount })}</p>
      )}
    </PricingReviewList>
  );
}
