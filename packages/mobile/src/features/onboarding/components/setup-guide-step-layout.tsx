import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { IconBadge } from "@/components/ui/icon-badge";
import { SPACING } from "@/lib/constants/theme";
import { EMPTY_STATE_ICON_SIZE } from "@/lib/constants/ui";
import type { SetupGuideStepLayoutProps } from "@/lib/interfaces/onboarding";

export function SetupGuideStepLayout({ icon, iconTone = "primary", title, description, children }: SetupGuideStepLayoutProps) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", gap: SPACING.md, paddingVertical: SPACING.xxl }}>
      <IconBadge name={icon} tone={iconTone} size={EMPTY_STATE_ICON_SIZE} />
      <View style={{ maxWidth: 384, gap: SPACING.xs, alignItems: "center" }}>
        <AppText size="lg" weight="semibold" heading accessibilityRole="header" style={{ textAlign: "center" }}>
          {title}
        </AppText>
        <AppText tone="secondary" style={{ textAlign: "center" }}>
          {description}
        </AppText>
      </View>
      {children}
    </View>
  );
}
