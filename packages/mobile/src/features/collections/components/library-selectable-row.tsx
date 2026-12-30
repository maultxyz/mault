import { View } from "react-native";
import { useTheme } from "@/hooks/use-theme";
import type { LibrarySelectableRowProps } from "@/lib/interfaces/library";

export function LibrarySelectableRow({ isSelected, children }: LibrarySelectableRowProps) {
  const colors = useTheme();
  return <View style={{ backgroundColor: isSelected ? colors.tonal : "transparent" }}>{children}</View>;
}
