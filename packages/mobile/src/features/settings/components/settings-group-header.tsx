import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { SPACING } from "@/lib/constants/theme";
import type { SettingsGroupHeaderProps } from "@/lib/interfaces/settings";

export function SettingsGroupHeader({ title }: SettingsGroupHeaderProps) {
  return (
    <View style={{ paddingTop: SPACING.md }}>
      <AppText size="xl" heading weight="bold" accessibilityRole="header">
        {title}
      </AppText>
    </View>
  );
}
