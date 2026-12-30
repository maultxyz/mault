import { StyleSheet, View } from "react-native";
import { useTheme } from "@/hooks/use-theme";
import { SPLIT_VIEW_LIST_WIDTH } from "@/lib/constants/layout";
import type { SplitViewProps } from "@/lib/interfaces/ui";

export function SplitView({ list, detail, listWidth = SPLIT_VIEW_LIST_WIDTH }: SplitViewProps) {
  const colors = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: "row" }}>
      <View style={{ width: listWidth, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colors.border }}>{list}</View>
      <View style={{ flex: 1 }}>{detail}</View>
    </View>
  );
}
