import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Platform, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { CALLOUT_ERROR_FADE_IN_MS } from "@/lib/constants/ui";
import { errorReasonText } from "@/lib/error-reason";
import type { CalloutProps } from "@/lib/interfaces/ui";

export function Callout({ tone = "info", title, description: givenDescription, error, action }: CalloutProps) {
  const { t } = useTranslation();
  const description = givenDescription ?? (error != null ? errorReasonText(error, t) : undefined);
  const colors = useTheme();
  const palette = {
    info: { bg: colors.infoMuted, fg: colors.infoForeground, icon: "info" },
    success: { bg: colors.successMuted, fg: colors.successForeground, icon: "success" },
    warning: { bg: colors.warningMuted, fg: colors.warningForeground, icon: "warning" },
    destructive: { bg: colors.destructiveMuted, fg: colors.destructiveForeground, icon: "error" },
  } as const;
  const { bg, fg, icon } = palette[tone];
  const announcesChanges = tone === "destructive";
  const announcement = [title, description].filter(Boolean).join(". ");
  useEffect(() => {
    if (announcesChanges && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcesChanges, announcement]);

  return (
    <Animated.View
      entering={tone === "destructive" ? FadeIn.duration(CALLOUT_ERROR_FADE_IN_MS) : undefined}
      accessibilityRole={tone === "destructive" || tone === "warning" ? "alert" : undefined}
      accessibilityLiveRegion={announcesChanges ? "polite" : "none"}
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: SPACING.sm,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm + 2,
        borderRadius: RADIUS.lg,
        borderCurve: "continuous",
        backgroundColor: bg,
      }}
    >
      <View style={{ marginTop: 1 }}>
        <Icon name={icon} size={16} color={fg} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <AppText size="xs" weight="medium" style={{ color: fg }}>
          {title}
        </AppText>
        {description ? (
          <AppText size="xs" style={{ color: fg }}>
            {description}
          </AppText>
        ) : null}
        {action && description ? <View style={{ alignItems: "flex-start", paddingTop: SPACING.xs + 2 }}>{action}</View> : null}
      </View>
      {action && !description ? <View style={{ flexShrink: 0 }}>{action}</View> : null}
    </Animated.View>
  );
}
