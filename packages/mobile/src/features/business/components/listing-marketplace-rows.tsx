import { MANAPOOL_MARKETPLACE_KEY, MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useManapoolActions } from "@/features/integrations/api/use-manapool-actions";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { INTEGRATIONS_SETTINGS_PATH, MARKETPLACES_SETTINGS_PATH } from "@/lib/constants/settings";
import type { ListingMarketplaceRow, ListingMarketplaceRowsProps } from "@/lib/interfaces/business";

export function ListingMarketplaceRows({ rows, canManage, canOpenSettings }: ListingMarketplaceRowsProps) {
  const { t, i18n } = useTranslation();
  const manapool = useManapoolActions();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const isQuickListingOn = billing.data?.featureFlags?.quickListing === true;
  const confirmListingReadyCards = () =>
    Alert.alert(t("business.readyToList.manapool.title"), t("business.readyToList.manapool.description"), [
      { text: t("settings.manapool.cancel"), style: "cancel" },
      { text: t("business.readyToList.manapool.action"), onPress: () => manapool.upload.mutate(null) },
    ]);
  const howText = ({ marketplace }: ListingMarketplaceRow) =>
    isQuickListingOn && marketplace.integration.listing === "automatic"
      ? t("business.readyToList.howAutomatic")
      : t(`business.listings.how.${marketplace.integration.listing}`, { marketplace: marketplace.name });
  const formatCount = (count: number) => count.toLocaleString(i18n.language);
  const confirmManapoolListingCheck = () =>
    Alert.alert(t("settings.manapool.checkListings"), t("settings.manapool.checkListingsDescription"), [
      { text: t("settings.manapool.cancel"), style: "cancel" },
      { text: t("settings.manapool.checkListings"), onPress: () => manapool.checkListings.mutate() },
    ]);

  const summaryOf = ({ listedCardCount, recentlyListedCardCount, priceUpdateCount, status }: ListingMarketplaceRow) =>
    [
      t("business.listings.counts.listed", { count: listedCardCount, formattedCount: formatCount(listedCardCount) }),
      recentlyListedCardCount > 0
        ? t("business.overview.tiles.marketplaceRecentlyListed", {
            count: recentlyListedCardCount,
            hours: MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
          })
        : null,
      priceUpdateCount
        ? t("business.listings.counts.pricesToSend", {
            count: priceUpdateCount,
            formattedCount: formatCount(priceUpdateCount),
          })
        : null,
      status?.syncsStock && status.pendingStockRemovalCount > 0
        ? t("business.listings.counts.takeDown", {
            count: status.pendingStockRemovalCount,
            formattedCount: formatCount(status.pendingStockRemovalCount),
          })
        : null,
      status?.isLinked === false ? t("business.listings.notLinked") : null,
    ]
      .filter(Boolean)
      .join(" · ");

  const actionOf = ({ marketplace, listedCardCount, readyCardCount, status }: ListingMarketplaceRow) => {
    if (marketplace.key === MANAPOOL_MARKETPLACE_KEY) {
      if (status?.isLinked === false && canManage) {
        return {
          actionLabel: t("business.listings.actions.link"),
          onPress: () => router.push(INTEGRATIONS_SETTINGS_PATH),
        };
      }
      if (manapool.canUpload && isQuickListingOn && readyCardCount > 0) {
        return {
          actionLabel: t("business.readyToList.manapool.action"),
          onPress: confirmListingReadyCards,
          disabled: manapool.upload.isPending,
        };
      }
      if (manapool.canUpload && listedCardCount > 0) {
        return {
          actionLabel: t("settings.manapool.checkListings"),
          onPress: confirmManapoolListingCheck,
          disabled: manapool.checkListings.isPending,
        };
      }
    }
    return canOpenSettings ? { onPress: () => router.push(MARKETPLACES_SETTINGS_PATH) } : {};
  };

  return (
    <ListGroup>
      {rows.map((row) => (
        <ListRow
          key={row.marketplace.key}
          title={row.marketplace.name}
          subtitle={`${summaryOf(row)}\n${howText(row)}`}
          subtitleNumberOfLines={5}
          {...actionOf(row)}
        />
      ))}
    </ListGroup>
  );
}
