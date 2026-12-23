import { View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import type { PrivateLockIconProps } from "@/lib/interfaces/private-inventory";

export function PrivateLockIcon({ accessibilityLabel }: PrivateLockIconProps) {
  const colors = useTheme();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Icon name="lock" size={16} color={colors.foregroundSecondary} />
    </View>
  );
}
