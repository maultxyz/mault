import { BUSINESS_OVERVIEW_SALES_DAYS, BUSINESS_STAGES } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { SectionHeader } from "@/components/ui/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTileSkeleton } from "@/components/ui/stat-tile-skeleton";
import {
  BUSINESS_OVERVIEW_BAND_GAP,
  BUSINESS_OVERVIEW_SKELETON_TODO_ROW_COUNT,
  BUSINESS_OVERVIEW_SKELETON_SALES_TILE_COUNT,
} from "@/lib/constants/business";
import { STATS_AREA_CHART } from "@/lib/constants/stats";
import { SPACING } from "@/lib/constants/theme";

export function BusinessOverviewSkeleton() {
  const { t } = useTranslation();
  return (
    <View style={{ gap: BUSINESS_OVERVIEW_BAND_GAP }}>
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("business.overview.flow.heading")} />
        <ListSkeleton rows={BUSINESS_STAGES.length} />
      </View>
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("business.overview.todo.heading")} />
        <ListSkeleton rows={BUSINESS_OVERVIEW_SKELETON_TODO_ROW_COUNT} />
      </View>
      <View style={{ gap: SPACING.md }}>
        <StatGroup heading={t("business.overview.sales.heading", { days: BUSINESS_OVERVIEW_SALES_DAYS })}>
          {Array.from({ length: BUSINESS_OVERVIEW_SKELETON_SALES_TILE_COUNT }).map((_, index) => (
            <StatTileSkeleton key={index} />
          ))}
        </StatGroup>
        <Skeleton height={STATS_AREA_CHART.height} />
      </View>
    </View>
  );
}
