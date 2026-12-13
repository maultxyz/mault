import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET, PRESSED_OPACITY } from "@/lib/constants/ui";
import type { SectionHeaderProps } from "@/lib/interfaces/ui";

export function SectionHeader({ title, action, isCollapsed, onToggleCollapsed }: SectionHeaderProps) {
  const colors = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 28,
      }}
    >
      {onToggleCollapsed ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: !isCollapsed }}
          onPress={onToggleCollapsed}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.xs,
            minHeight: MIN_TOUCH_TARGET,
            opacity: pressed ? PRESSED_OPACITY : 1,
          })}
        >
          <AppText size="lg" heading weight="semibold">
            {title}
          </AppText>
          <Icon name={isCollapsed ? "chevron" : "expand"} size={18} color={colors.foregroundSecondary} />
        </Pressable>
      ) : (
        <AppText size="lg" heading weight="semibold" accessibilityRole="header">
          {title}
        </AppText>
      )}
      {action}
    </View>
  );
}
