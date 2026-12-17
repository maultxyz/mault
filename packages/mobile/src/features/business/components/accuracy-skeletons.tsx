import { View } from "react-native";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { SectionSkeleton } from "@/components/ui/section-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTileSkeleton } from "@/components/ui/stat-tile-skeleton";
import { ACCURACY_PROGRESS_TILE_COUNT, ACCURACY_STAT_TILE_COUNT, BUSINESS_LIST_SKELETON_ROWS } from "@/lib/constants/business";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { BUTTON_HEIGHTS } from "@/lib/constants/ui";
import { CONTROL_RADIUS, FONT_SIZE, SPACING } from "@/lib/constants/theme";

export function AccuracyReportSkeleton() {
  return (
    <>
      <SectionSkeleton>
        <StatGroup>
          {Array.from({ length: ACCURACY_STAT_TILE_COUNT }).map((_, index) => (
            <StatTileSkeleton key={index} hasIcon={false} />
          ))}
        </StatGroup>
      </SectionSkeleton>
      <Skeleton width="80%" height={FONT_SIZE.xs} />
      <SectionSkeleton>
        <ListSkeleton rows={BUSINESS_LIST_SKELETON_ROWS} leading="none" hasSubtitle hasTrailing />
      </SectionSkeleton>
    </>
  );
}

export function SpotCheckSkeleton() {
  return (
    <>
      <SectionSkeleton>
        <StatGroup>
          {Array.from({ length: ACCURACY_PROGRESS_TILE_COUNT }).map((_, index) => (
            <StatTileSkeleton key={index} hasIcon={false} hasHint={false} />
          ))}
        </StatGroup>
      </SectionSkeleton>
      <Skeleton width={120} height={FONT_SIZE.sm} style={{ alignSelf: "center" }} />
      <View style={{ flexDirection: "row", gap: SPACING.md }}>
        <View style={{ flex: 1, aspectRatio: CARD_ASPECT_RATIO }}>
          <Skeleton height="100%" />
        </View>
        <View style={{ flex: 1, aspectRatio: CARD_ASPECT_RATIO }}>
          <Skeleton height="100%" />
        </View>
      </View>
      <Skeleton width="70%" height={FONT_SIZE.base} />
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <View style={{ flex: 1 }}>
          <Skeleton height={BUTTON_HEIGHTS.lg} radius={CONTROL_RADIUS} />
        </View>
        <View style={{ flex: 1 }}>
          <Skeleton height={BUTTON_HEIGHTS.lg} radius={CONTROL_RADIUS} />
        </View>
      </View>
    </>
  );
}
