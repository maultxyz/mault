import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { useTheme } from "@/hooks/use-theme";
import { PRESS_SCALE_SMALL_CONTROL } from "@/lib/constants/motion";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { QUICK_ACTION_ICON_SIZE } from "@/lib/constants/ui";
import type { QuickActionsProps } from "@/lib/interfaces/ui";

export function QuickActions({ actions }: QuickActionsProps) {
  const colors = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
      {actions.map((action) => (
        <PressableScale
          key={action.key}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          pressedScale={PRESS_SCALE_SMALL_CONTROL}
          style={{
            flex: 1,
            minWidth: 0,
            alignItems: "center",
            gap: SPACING.xs + 2,
          }}
        >
          <View
            style={{
              width: QUICK_ACTION_ICON_SIZE,
              height: QUICK_ACTION_ICON_SIZE,
              borderRadius: RADIUS.full,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: action.isPrimary ? colors.primary : colors.card,
            }}
          >
            <Icon name={action.icon} size={22} color={action.isPrimary ? colors.primaryForeground : action.isDestructive ? colors.destructiveForeground : colors.foreground} />
          </View>
          <AppText size="xs" weight="medium" numberOfLines={2} style={{ textAlign: "center" }}>
            {action.label}
          </AppText>
        </PressableScale>
      ))}
    </View>
  );
}
