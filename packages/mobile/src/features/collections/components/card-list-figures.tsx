import { Pressable, View } from "react-native";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { CARD_LIST_FIGURES_HIT_SLOP, PRESSED_OPACITY } from "@/lib/constants/ui";
import type { CardListFiguresProps } from "@/lib/interfaces/collections";

export function CardListFigures({ figures, privateLabel, accessibilityHint, onPress, trailing }: CardListFiguresProps) {
  const colors = useTheme();
  const text = figures.filter(Boolean).join(" · ");
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, minHeight: 24 }}>
      {privateLabel ? <PrivateLockIcon accessibilityLabel={privateLabel} /> : null}
      <Pressable
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityHint={accessibilityHint}
        disabled={!onPress}
        hitSlop={CARD_LIST_FIGURES_HIT_SLOP}
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 2,
          flexShrink: 1,
          opacity: pressed ? PRESSED_OPACITY : 1,
        })}
      >
        <AppText size="sm" weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
          {text}
        </AppText>
        {onPress ? <Icon name="chevron" size={16} color={colors.foregroundSecondary} /> : null}
      </Pressable>
      {trailing}
    </View>
  );
}
