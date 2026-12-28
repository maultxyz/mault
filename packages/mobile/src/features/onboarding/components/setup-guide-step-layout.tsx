import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { ArrivingIconBadge } from "@/components/ui/arriving-icon-badge";
import { SPACING } from "@/lib/constants/theme";
import { EMPTY_STATE_ICON_SIZE } from "@/lib/constants/ui";
import type { SetupGuideStepLayoutProps } from "@/lib/interfaces/onboarding";

export function SetupGuideStepLayout({ icon, iconTone = "primary", title, description, celebrates = false, children }: SetupGuideStepLayoutProps) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", gap: SPACING.md, paddingVertical: SPACING.xxl }}>
      <ArrivingIconBadge name={icon} tone={iconTone} size={EMPTY_STATE_ICON_SIZE} celebrates={celebrates} />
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
