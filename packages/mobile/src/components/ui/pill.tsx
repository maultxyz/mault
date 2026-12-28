import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { BADGE_RADIUS, CARD_ART_BADGE_RADIUS, SPACING } from "@/lib/constants/theme";
import { PILL_MIN_HEIGHT } from "@/lib/constants/ui";
import type { PillProps } from "@/lib/interfaces/ui";

export function Pill({ label, tone = "neutral", icon, floatsOverCardArt = false }: PillProps) {
  const colors = useTheme();
  const palette = {
    neutral: { bg: floatsOverCardArt ? colors.card : colors.tonal, fg: colors.foreground },
    info: { bg: colors.infoMuted, fg: colors.infoForeground },
    success: { bg: colors.successMuted, fg: colors.successForeground },
    warning: { bg: colors.warningMuted, fg: colors.warningForeground },
    destructive: { bg: colors.destructiveMuted, fg: colors.destructiveForeground },
    primary: { bg: colors.primary, fg: colors.primaryForeground },
  }[tone];
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        minHeight: PILL_MIN_HEIGHT,
        gap: SPACING.xs,
        paddingHorizontal: floatsOverCardArt ? SPACING.xs + 2 : SPACING.sm,
        borderRadius: floatsOverCardArt ? CARD_ART_BADGE_RADIUS : BADGE_RADIUS,
        backgroundColor: palette.bg,
      }}
    >
      {icon ? <Icon name={icon} size={10} color={palette.fg} /> : null}
      <AppText
        size="2xs"
        weight="medium"
        style={{ color: palette.fg, lineHeight: 14 }}
      >
        {label}
      </AppText>
    </View>
  );
}
