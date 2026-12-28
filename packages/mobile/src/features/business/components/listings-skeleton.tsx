import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { SectionHeader } from "@/components/ui/section-header";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTileSkeleton } from "@/components/ui/stat-tile-skeleton";
import { LISTINGS_SKELETON_MARKETPLACE_ROW_COUNT, LISTINGS_SKELETON_TILE_COUNT } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";

export function ListingsSkeleton() {
  const { t } = useTranslation();
  return (
    <View style={{ gap: SPACING.xl }}>
      <StatGroup heading={t("business.listings.figures.heading")}>
        {Array.from({ length: LISTINGS_SKELETON_TILE_COUNT }).map((_, index) => (
          <StatTileSkeleton key={index} isCompact />
        ))}
      </StatGroup>
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("business.listings.marketplaces.heading")} />
        <ListSkeleton rows={LISTINGS_SKELETON_MARKETPLACE_ROW_COUNT} hasSubtitle />
      </View>
    </View>
  );
}
