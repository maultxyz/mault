import { View } from "react-native";
import { TextLineSkeleton } from "@/components/ui/text-line-skeleton";
import { SPACING } from "@/lib/constants/theme";
import type { StatTileSkeletonProps } from "@/lib/interfaces/ui";

export function StatTileSkeleton({ hasHint = true, isCompact = false }: StatTileSkeletonProps) {
  return (
    <View style={isCompact ? { width: "33.33%" } : { flexGrow: 1, flexBasis: "50%" }}>
      <View style={{ padding: isCompact ? SPACING.sm : SPACING.md }}>
        <View style={{ gap: 2 }}>
          <TextLineSkeleton size={isCompact ? "lg" : "xs"} heading={isCompact} width="50%" />
          <TextLineSkeleton size={isCompact ? "xs" : "xl"} heading={!isCompact} width="70%" />
          {hasHint && !isCompact ? <TextLineSkeleton size="xs" width="60%" /> : null}
        </View>
      </View>
    </View>
  );
}
