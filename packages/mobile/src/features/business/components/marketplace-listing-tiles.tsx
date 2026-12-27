import {
  MANAPOOL_MARKETPLACE_KEY,
  MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
  marketplaceByKey,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { StatTile } from "@/components/ui/stat-tile";
import { useManapoolActions } from "@/features/integrations/api/use-manapool-actions";
import { useCompactCount } from "@/hooks/use-compact-count";
import type { MarketplaceListingTilesProps } from "@/lib/interfaces/business";

export function MarketplaceListingTiles({ listings }: MarketplaceListingTilesProps) {
  const { t } = useTranslation();
  const compactCount = useCompactCount();
  const manapool = useManapoolActions();
  const confirmManapoolListingCheck = () =>
    Alert.alert(t("settings.manapool.checkListings"), t("settings.manapool.checkListingsDescription"), [
      { text: t("settings.manapool.cancel"), style: "cancel" },
      { text: t("settings.manapool.checkListings"), onPress: () => manapool.checkListings.mutate() },
    ]);

  return listings.map(({ marketplace, listedCardCount, recentlyListedCardCount }) => (
    <StatTile
      key={marketplace}
      icon="send"
      tone="value"
      label={t("business.overview.tiles.marketplaceListed", {
        marketplace: marketplaceByKey(marketplace)?.name ?? marketplace,
      })}
      {...compactCount(listedCardCount)}
      hint={t("business.overview.tiles.marketplaceRecentlyListed", {
        count: recentlyListedCardCount,
        hours: MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
      })}
      onPress={
        marketplace === MANAPOOL_MARKETPLACE_KEY &&
        listedCardCount > 0 &&
        manapool.canUpload &&
        !manapool.checkListings.isPending
          ? confirmManapoolListingCheck
          : undefined
      }
    />
  ));
}
