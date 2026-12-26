import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SettingsSection } from "@/components/settings-section";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CardImage } from "@/components/card-image";
import { marketplacePriceUpdatesQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useUpdateMarketplacePrices } from "@/features/business/api/use-update-marketplace-prices";
import type { MarketplacePriceUpdateRowProps } from "@/lib/interfaces/business";
import { formatPriceInCurrency, marketplaceByKey, marketplacePriceChangeDirection } from "@magic-vault/shared";
import { IconCircleCheck, IconLoader2, IconRefresh } from "@tabler/icons-react";
import { MarketplacePriceChangeArrow } from "@/features/business/components/marketplace-price-change-arrow";
import { PRICE_CHANGE_TEXT_CLASS } from "@/lib/constants/business";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

function MarketplacePriceUpdateRow({ update, currency }: MarketplacePriceUpdateRowProps) {
  const { t } = useTranslation("business");
  const { t: tCards } = useTranslation("cards");
  const details = [
    update.setName,
    update.collectorNumber ? `#${update.collectorNumber}` : null,
    update.condition ? tCards(`condition.names.${update.condition}`) : null,
    update.isFoil ? (update.foilType ?? tCards("cardContextMenu.foil")) : null,
  ].filter(Boolean);
  return (
    <li className="flex items-start gap-3 px-2 py-1.5 md:gap-2">
      <span className="aspect-[2.5/3.5] w-8 shrink-0 overflow-hidden rounded-sm">
        <CardImage src={update.imageUrl ?? undefined} alt="" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">
          {update.name}
          {update.scanIds.length > 1 && (
            <span className="text-foreground/70"> {t("priceUpdates.copies", { count: update.scanIds.length })}</span>
          )}
        </span>
        <span className="truncate text-xs text-foreground/70">{details.join(" · ")}</span>
      </span>
      <ul className="flex shrink-0 flex-col items-end gap-0.5 text-sm tabular-nums">
        {update.changes.map((change) => (
          <li key={change.marketplace} className="flex items-center gap-1">
            <span className="text-xs text-foreground/70">{marketplaceByKey(change.marketplace)?.name}</span>
            <span className="text-foreground/70">
              {change.sentPrice == null
                ? t("priceUpdates.notRecorded")
                : formatPriceInCurrency(change.sentPrice, currency)}
            </span>
            <MarketplacePriceChangeArrow direction={marketplacePriceChangeDirection(change)} />
            <span className="sr-only">{t(`priceUpdates.directions.${marketplacePriceChangeDirection(change)}`)}</span>
            <span className={cn("font-medium", PRICE_CHANGE_TEXT_CLASS[marketplacePriceChangeDirection(change)])}>
              {formatPriceInCurrency(change.price, currency)}
            </span>
          </li>
        ))}
      </ul>
    </li>
  );
}

export function MarketplacePriceUpdates() {
  const { t } = useTranslation("business");
  const { orgId, access, isLoading: isAccessLoading } = useBusinessAccess();
  const canManage = !!access?.canManageSettings;
  const priceUpdates = useQuery(marketplacePriceUpdatesQueryOptions(orgId, canManage));
  const updatePrices = useUpdateMarketplacePrices();
  if (!isAccessLoading && !canManage) {
    return <Callout variant="info">{t("settings.managersOnly")}</Callout>;
  }
  if (priceUpdates.isError) {
    return (
      <LoadErrorCallout message={t("priceUpdates.loadFailed")} onRetry={() => void priceUpdates.refetch()} />
    );
  }
  const data = priceUpdates.data;
  if (!data) {
    return (
      <SkeletonStatus>
        <Skeleton className="h-64 w-full rounded-card" />
      </SkeletonStatus>
    );
  }
  const marketplaces = data.counts.map((count) => ({ ...count, marketplace: marketplaceByKey(count.marketplace) }));
  const updatableCount = marketplaces.filter((count) => count.marketplace?.integration.priceUpdates === "automatic").length;
  const pricingToolMarketplaces = marketplaces.filter(
    (count) => count.marketplace && count.marketplace.integration.priceUpdates !== "automatic",
  );
  const hiddenUpdateCount = data.totalUpdateCount - data.updates.length;
  return (
    <SettingsSection
      heading={t("priceUpdates.heading")}
      description={t("priceUpdates.description")}
      action={
        updatableCount > 0 ? (
          <Button variant="outline" disabled={updatePrices.isPending} onClick={() => updatePrices.mutate()}>
            {updatePrices.isPending ? (
              <IconLoader2 className="animate-spin motion-reduce:animate-none" />
            ) : (
              <IconRefresh />
            )}
            {updatePrices.isPending ? t("priceUpdates.updating") : t("priceUpdates.update")}
          </Button>
        ) : undefined
      }
    >
      {data.updates.length === 0 ? (
        <EmptyState
          icon={IconCircleCheck}
          title={t("priceUpdates.emptyTitle")}
          description={t("priceUpdates.emptyDescription")}
        />
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-foreground/70">
            {marketplaces
              .map(({ marketplace, copyCount }) =>
                t("priceUpdates.marketplaceCount", { marketplace: marketplace?.name, count: copyCount }),
              )
              .join(" · ")}
          </p>
          {pricingToolMarketplaces.map(({ marketplace }) => (
            <Callout key={marketplace!.key} variant="info">
              {t(
                marketplace!.integration.priceUpdates === "csvExport"
                  ? "priceUpdates.csvExportHint"
                  : "priceUpdates.pricingToolHint",
                { marketplace: marketplace!.name },
              )}
            </Callout>
          ))}
          <div className="rounded-card border bg-card p-3 md:p-2">
            <ul className="flex flex-col">
              {data.updates.map((update) => (
                <MarketplacePriceUpdateRow key={update.scanIds[0]} update={update} currency={data.currency} />
              ))}
            </ul>
            {hiddenUpdateCount > 0 && (
              <p className="px-2 pt-1 text-xs text-foreground/70">
                {t("priceUpdates.moreCards", { count: hiddenUpdateCount })}
              </p>
            )}
          </div>
        </div>
      )}
    </SettingsSection>
  );
}
