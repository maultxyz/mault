import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { CARD_DETAIL_STATUS_ICON_SIZE } from "@/lib/constants/cards";
import { SPACING } from "@/lib/constants/theme";
import type { CardDetailStatusLineProps, CardDetailStatusTone } from "@/lib/interfaces/cards";

export function CardDetailStatusLine({ statuses }: CardDetailStatusLineProps) {
  const colors = useTheme();
  if (statuses.length === 0) return null;
  const toneColor = (tone: CardDetailStatusTone) =>
    ({
      warning: colors.warningForeground,
      success: colors.successForeground,
      info: colors.infoForeground,
      secondary: colors.foregroundSecondary,
    })[tone];
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: SPACING.md, rowGap: 2 }}>
      {statuses.map((status) => (
        <View key={status.key} style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          <Icon name={status.icon} size={CARD_DETAIL_STATUS_ICON_SIZE} color={toneColor(status.tone)} />
          <AppText size="xs" weight="medium" tone={status.tone}>
            {status.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}
