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
    info: { bg: colors.infoMuted, border: colors.infoBorder, fg: colors.infoForeground, icon: "info" },
    success: { bg: colors.successMuted, border: colors.successBorder, fg: colors.successForeground, icon: "success" },
    warning: { bg: colors.warningMuted, border: colors.warningBorder, fg: colors.warningForeground, icon: "warning" },
    destructive: { bg: colors.destructiveMuted, border: colors.destructiveBorder, fg: colors.destructiveForeground, icon: "error" },
  } as const;
  const { bg, border, fg, icon } = palette[tone];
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
        paddingVertical: SPACING.sm,
        borderRadius: RADIUS.lg,
        borderCurve: "continuous",
        borderWidth: 1,
        borderColor: border,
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
      </View>
      {action ? <View style={{ flexShrink: 0 }}>{action}</View> : null}
    </Animated.View>
  );
}
