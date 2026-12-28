import { View } from "react-native";
import { useTheme } from "@/hooks/use-theme";
import { SCREEN_GUTTER } from "@/lib/constants/theme";

export function ListDivider() {
  const colors = useTheme();
  return <View accessible={false} style={{ height: 1, marginHorizontal: SCREEN_GUTTER, backgroundColor: colors.border }} />;
}
