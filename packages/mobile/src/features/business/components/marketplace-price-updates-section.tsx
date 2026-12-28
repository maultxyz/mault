import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { formatPriceInCurrency, marketplaceByKey, marketplacePriceChangeDirection } from "@magic-vault/shared";
import { PRICE_CHANGE_ARROW, PRICE_CHANGE_TONE } from "@/lib/constants/business";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { marketplacePriceUpdatesQueryOptions } from "@/features/business/api/business";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-workflow-enabled";
import { useMarketplacePriceFile } from "@/features/business/api/use-marketplace-price-file";
import { useUpdateMarketplacePrices } from "@/features/business/api/use-update-marketplace-prices";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import type { MarketplacePriceUpdateRowProps } from "@/lib/interfaces/business";

function MarketplacePriceUpdateRow({ update, currency }: MarketplacePriceUpdateRowProps) {
  const { t } = useTranslation();
  const details = [
    update.setName,
    update.collectorNumber ? `#${update.collectorNumber}` : null,
    update.condition ? t(`cardDetail.conditions.${update.condition}`) : null,
    update.isFoil ? (update.foilType ?? t("cards.foil")) : null,
  ].filter(Boolean);
  const changeLines = update.changes.map((change) => {
    const name = marketplaceByKey(change.marketplace)?.name ?? change.marketplace;
    const sent =
      change.sentPrice == null
        ? t("business.overview.priceUpdates.notRecorded")
        : formatPriceInCurrency(change.sentPrice, currency);
    const direction = marketplacePriceChangeDirection(change);
    const price = formatPriceInCurrency(change.price, currency);
    return {
      key: change.marketplace,
      text: `${name}: ${sent} `,
      direction,
      price,
      label: `${name}: ${sent}, ${t(`business.overview.priceUpdates.directions.${direction}`)} ${price}`,
    };
  });
  return (
    <ListRow
      leading={<CardThumbnail imageUrl={update.imageUrl} />}
      title={
        update.scanIds.length > 1
          ? `${update.name} ${t("business.overview.priceUpdates.copies", { count: update.scanIds.length })}`
          : update.name
      }
      subtitle={details.join(" · ")}
      right={
        <View style={{ alignItems: "flex-end", gap: 2 }}>
          {changeLines.map((line) => (
            <AppText key={line.key} size="xs" tone="secondary" accessibilityLabel={line.label}>
              {line.text}
              <AppText size="xs" weight="semibold" tone={PRICE_CHANGE_TONE[line.direction]}>
                {`${PRICE_CHANGE_ARROW[line.direction]} ${line.price}`}
              </AppText>
            </AppText>
          ))}
        </View>
      }
    />
  );
}

export function MarketplacePriceUpdatesSection() {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const priceUpdates = useQuery(marketplacePriceUpdatesQueryOptions(orgId, true));
  const updatePrices = useUpdateMarketplacePrices();
  const canExportPriceFile = useBusinessWorkflowEnabled();
  const priceFile = useMarketplacePriceFile();
  const data = priceUpdates.data;
  if (priceUpdates.isError) {
    return (
      <QueryErrorState
        title={t("business.overview.priceUpdates.loadFailed")}
        error={priceUpdates.error}
        onRetry={() => void priceUpdates.refetch()}
        isRetrying={priceUpdates.isRefetching}
      />
    );
  }
  if (!data) return <ListSkeleton rows={4} leading="thumbnail" hasSubtitle subtitleLines={2} />;
  if (data.updates.length === 0) {
    return (
      <EmptyState
        icon="check"
        title={t("business.overview.priceUpdates.emptyTitle")}
        description={t("business.overview.priceUpdates.emptyDescription")}
      />
    );
  }
  const marketplaces = data.counts.map((count) => ({ ...count, marketplace: marketplaceByKey(count.marketplace) }));
  const hasUpdatableMarketplace = marketplaces.some((count) => count.marketplace?.integration.priceUpdates === "automatic");
  const hiddenUpdateCount = data.totalUpdateCount - data.updates.length;
  return (
    <SettingsSection
      title={t("business.pricingWorkspace.views.updates")}
      description={t("business.overview.priceUpdates.description")}
    >
      <View style={{ gap: 2 }}>
        {marketplaces.map(({ marketplace, copyCount }) => (
          <AppText key={marketplace?.key} size="sm" tone="secondary">
            {t("business.overview.priceUpdates.marketplaceCount", { marketplace: marketplace?.name, count: copyCount })}
            {marketplace && marketplace.integration.priceUpdates !== "automatic"
              ? ` ${t(
                  marketplace.integration.priceUpdates === "csvExport"
                    ? canExportPriceFile
                      ? "business.priceFile.hint"
                      : "business.overview.priceUpdates.csvExportHint"
                    : canExportPriceFile
                      ? "business.priceFile.pricingToolHint"
                      : "business.overview.priceUpdates.pricingToolHint",
                  { marketplace: marketplace.name },
                )}`
              : ""}
          </AppText>
        ))}
      </View>
      <ListGroup>
        {hasUpdatableMarketplace ? (
          <ListRow
            icon="refresh"
            title={
              updatePrices.isPending
                ? t("business.overview.priceUpdates.updating")
                : t("business.overview.priceUpdates.update")
            }
            disabled={updatePrices.isPending}
            onPress={() => updatePrices.mutate()}
          />
        ) : null}
        {canExportPriceFile
          ? marketplaces.map(({ marketplace }) =>
              marketplace ? (
                <ListRow
                  key={marketplace.key}
                  icon="share"
                  title={t("business.priceFile.forMarketplace", { marketplace: marketplace.name })}
                  disabled={priceFile.isPending}
                  onPress={() => priceFile.askToCreateFile(marketplace.key)}
                />
              ) : null,
            )
          : null}
        {data.updates.map((update) => (
          <MarketplacePriceUpdateRow key={update.scanIds[0]} update={update} currency={data.currency} />
        ))}
      </ListGroup>
      {hiddenUpdateCount > 0 ? (
        <AppText size="xs" tone="secondary">
          {t("business.overview.priceUpdates.moreCards", { count: hiddenUpdateCount })}
        </AppText>
      ) : null}
    </SettingsSection>
  );
}
