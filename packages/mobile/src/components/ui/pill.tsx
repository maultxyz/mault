import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { BADGE_RADIUS, CARD_ART_BADGE_RADIUS, SPACING, STATUS_BADGE_BORDER_ALPHA_HEX } from "@/lib/constants/theme";
import { PILL_MIN_HEIGHT } from "@/lib/constants/ui";
import type { PillProps } from "@/lib/interfaces/ui";

export function Pill({ label, tone = "neutral", icon, floatsOverCardArt = false }: PillProps) {
  const colors = useTheme();
  const palette = {
    neutral: { bg: colors.tonal, border: "transparent", fg: colors.foreground },
    info: { bg: colors.infoMuted, border: colors.infoBorder + STATUS_BADGE_BORDER_ALPHA_HEX, fg: colors.infoForeground },
    success: { bg: colors.successMuted, border: colors.successBorder + STATUS_BADGE_BORDER_ALPHA_HEX, fg: colors.successForeground },
    warning: { bg: colors.warningMuted, border: colors.warningBorder + STATUS_BADGE_BORDER_ALPHA_HEX, fg: colors.warningForeground },
    destructive: { bg: colors.destructiveMuted, border: colors.destructiveBorder + STATUS_BADGE_BORDER_ALPHA_HEX, fg: colors.destructiveForeground },
    primary: { bg: colors.primary, border: "transparent", fg: colors.primaryForeground },
  }[tone];
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        minHeight: PILL_MIN_HEIGHT,
        gap: SPACING.xs,
        paddingHorizontal: SPACING.xs + 2,
        borderRadius: floatsOverCardArt ? CARD_ART_BADGE_RADIUS : BADGE_RADIUS,
        borderWidth: 1,
        backgroundColor: palette.bg,
        borderColor: palette.border,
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
