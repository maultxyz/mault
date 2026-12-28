import { View } from "react-native";
import { TextLineSkeleton } from "@/components/ui/text-line-skeleton";
import { SPACING } from "@/lib/constants/theme";
import type { StatTileSkeletonProps } from "@/lib/interfaces/ui";

export function StatTileSkeleton({ hasHint = true }: StatTileSkeletonProps) {
  return (
    <View style={{ flexGrow: 1, flexBasis: "50%" }}>
      <View style={{ padding: SPACING.md }}>
        <View style={{ gap: 2 }}>
          <TextLineSkeleton size="xs" width="50%" />
          <TextLineSkeleton size="xl" heading width="70%" />
          {hasHint ? <TextLineSkeleton size="xs" width="60%" /> : null}
        </View>
      </View>
    </View>
  );
}
