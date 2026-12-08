import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import type { ValueChangeLineProps } from "@/lib/interfaces/library";

export function ValueChangeLine({ change, caption, size = "xs" }: ValueChangeLineProps) {
  const colors = useTheme();
  const tone = change.direction === "up" ? "success" : change.direction === "down" ? "destructive" : "secondary";
  const color =
    change.direction === "up"
      ? colors.successForeground
      : change.direction === "down"
        ? colors.destructiveForeground
        : colors.foregroundSecondary;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 2, flexShrink: 1 }}>
      {change.direction === "flat" ? null : (
        <Icon name={change.direction === "up" ? "arrowUp" : "arrowDown"} size={size === "xs" ? 12 : 14} color={color} />
      )}
      <AppText size={size} weight="medium" tone={tone} numberOfLines={1} style={{ flexShrink: 1 }}>
        {caption ? `${change.change} (${change.percent}) ${caption}` : change.change}
      </AppText>
    </View>
  );
}
