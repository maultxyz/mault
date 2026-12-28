import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { useTheme } from "@/hooks/use-theme";
import { CONTROL_RADIUS, RADIUS, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { CHIP_MIN_HEIGHT, COUNT_BADGE_LINE_HEIGHT, COUNT_BADGE_MIN_SIZE, MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import type { TabStripProps } from "@/lib/interfaces/ui";

export function TabStrip<T extends string>({ items, value, onChange, inline = false }: TabStripProps<T>) {
  const colors = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        columnGap: SPACING.xs,
        rowGap: SPACING.sm,
        paddingHorizontal: inline ? 0 : SCREEN_GUTTER,
      }}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <Pressable
            key={item.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            hitSlop={{ top: (MIN_TOUCH_TARGET - CHIP_MIN_HEIGHT) / 2, bottom: (MIN_TOUCH_TARGET - CHIP_MIN_HEIGHT) / 2 }}
            onPress={() => onChange(item.value)}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              minHeight: CHIP_MIN_HEIGHT,
              paddingHorizontal: SPACING.md + 2,
              borderRadius: CONTROL_RADIUS,
              backgroundColor: active ? colors.primarySelected : pressed ? colors.tonal : "transparent",
            })}
          >
            <AppText size="sm" weight={active ? "semibold" : "medium"} tone={active ? "primary" : "secondary"}>
              {item.label}
            </AppText>
            {item.badge ? (
              <View
                style={{
                  minWidth: COUNT_BADGE_MIN_SIZE,
                  minHeight: COUNT_BADGE_MIN_SIZE,
                  paddingHorizontal: 4,
                  paddingVertical: 1,
                  borderRadius: RADIUS.full,
                  backgroundColor: colors.destructiveStrong,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AppText size="2xs" weight="semibold" style={{ color: colors.onStatusStrong, lineHeight: COUNT_BADGE_LINE_HEIGHT }}>
                  {item.badge > 99 ? "99+" : String(item.badge)}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
