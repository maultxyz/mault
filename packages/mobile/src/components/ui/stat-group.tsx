import { View } from "react-native";
import { SectionHeader } from "@/components/ui/section-header";
import { useTheme } from "@/hooks/use-theme";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import type { StatGroupProps } from "@/lib/interfaces/ui";

export function StatGroup({ heading, children }: StatGroupProps) {
  const colors = useTheme();
  return (
    <View style={{ gap: SPACING.sm }}>
      {heading ? <SectionHeader title={heading} /> : null}
      <View
        style={{
          overflow: "hidden",
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: SURFACE_RADIUS,
          borderCurve: "continuous",
          backgroundColor: colors.card,
        }}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginRight: -1, marginBottom: -1 }}>{children}</View>
      </View>
    </View>
  );
}
