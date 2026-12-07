import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { FoilGradient } from "@/components/cards/foil-gradient";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { BADGE_RADIUS, SPACING } from "@/lib/constants/theme";
import { FOIL_TEXT_COLOR, PILL_MIN_HEIGHT, PILL_STATUS_LETTER_SPACING } from "@/lib/constants/ui";
import type { FoilPillProps } from "@/lib/interfaces/ui";

export function FoilPill({ foilType }: FoilPillProps) {
  const { t } = useTranslation();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        maxWidth: "100%",
        minHeight: PILL_MIN_HEIGHT,
        gap: SPACING.xs,
        paddingHorizontal: SPACING.sm,
        borderRadius: BADGE_RADIUS,
        overflow: "hidden",
      }}
    >
      <FoilGradient borderRadius={BADGE_RADIUS} />
      <Icon name="sparkles" size={10} color={FOIL_TEXT_COLOR} />
      <AppText
        size="2xs"
        weight="semibold"
        numberOfLines={1}
        style={{ flexShrink: 1, color: FOIL_TEXT_COLOR, lineHeight: 14, textTransform: "uppercase", letterSpacing: PILL_STATUS_LETTER_SPACING }}
      >
        {foilType ?? t("cards.foil")}
      </AppText>
    </View>
  );
}
