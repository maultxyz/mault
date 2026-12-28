import { View } from "react-native";
import { Skeleton } from "@/components/ui/skeleton";
import { TextLineSkeleton } from "@/components/ui/text-line-skeleton";
import { useTheme } from "@/hooks/use-theme";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { STAT_TILE_ICON_SIZE } from "@/lib/constants/ui";
import type { StatTileSkeletonProps } from "@/lib/interfaces/ui";

export function StatTileSkeleton({ hasIcon = true, hasHint = true }: StatTileSkeletonProps) {
  const colors = useTheme();
  return (
    <View style={{ flexGrow: 1, flexBasis: "50%", borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.border }}>
      <View style={{ padding: SPACING.md, gap: SPACING.sm }}>
        {hasIcon ? <Skeleton width={STAT_TILE_ICON_SIZE} height={STAT_TILE_ICON_SIZE} radius={RADIUS.full} /> : null}
        <View style={{ gap: 2 }}>
          <TextLineSkeleton size="xs" width="50%" />
          <TextLineSkeleton size="xl" heading width="70%" />
          {hasHint ? <TextLineSkeleton size="xs" width="60%" /> : null}
        </View>
      </View>
    </View>
  );
}
