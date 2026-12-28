import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { IconBadge } from "@/components/ui/icon-badge";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { shopCatalogsQueryOptions } from "@/features/business/api/shop-catalogs";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import { LIST_ROW_ICON_SIZE } from "@/lib/constants/ui";
import type { BusinessOverviewSetupProps } from "@/lib/interfaces/business";

export function BusinessOverviewSetup({
  listingReadiness,
  canManageCatalogs,
  onOpenCardsToList,
  onOpenCatalogs,
}: BusinessOverviewSetupProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const shopCatalogs = useQuery(shopCatalogsQueryOptions(orgId, canManageCatalogs));
  const collections = listingReadiness?.collections ?? [];
  const catalogCount = canManageCatalogs ? (shopCatalogs.data?.length ?? 0) : 0;
  const hasCatalogError = canManageCatalogs && shopCatalogs.isError;
  if (collections.length === 0 && catalogCount === 0 && !hasCatalogError) return null;

  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("business.overview.setup.heading")} />
      <ListGroup>
        {listingReadiness && collections.length > 0 ? (
          <ListRow
            icon="collections"
            title={t("business.overview.listing.heading")}
            subtitle={t("business.overview.listing.collectionCounts", {
              ready: listingReadiness.readyCardCount,
              notReady: listingReadiness.notReadyCardCount,
              listed: collections.reduce((sum, collection) => sum + collection.listedCardCount, 0),
            })}
            onPress={onOpenCardsToList}
          />
        ) : null}
        {hasCatalogError ? (
          <ListRow
            leading={<IconBadge name="error" tone="destructive" size={LIST_ROW_ICON_SIZE} />}
            title={t("business.overview.catalogs.loadFailed")}
            actionLabel={t("recovery.retry")}
            disabled={shopCatalogs.isRefetching}
            onPress={() => void shopCatalogs.refetch()}
          />
        ) : null}
        {catalogCount > 0 ? (
          <ListRow
            icon="store"
            title={t("business.views.catalogs")}
            subtitle={t("business.overview.catalogs.summary", { count: catalogCount })}
            onPress={onOpenCatalogs}
          />
        ) : null}
      </ListGroup>
    </View>
  );
}
