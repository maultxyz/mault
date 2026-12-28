import { Pressable, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { AppText } from "@/components/ui/app-text";
import { useTheme } from "@/hooks/use-theme";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { STAT_TILE_DOT_SIZE, STAT_TILE_ICON_SIZE } from "@/lib/constants/ui";
import type { StatTileProps } from "@/lib/interfaces/ui";

export function StatTile({
  label,
  value,
  exactValue,
  hint,
  secondaryHint,
  dotColor,
  icon,
  onPress,
  isCompact = false,
}: StatTileProps) {
  const colors = useTheme();
  const accessibilityLabel = [`${label}: ${exactValue ?? value}`, hint, secondaryHint].filter(Boolean).join(", ");
  const tileStyle = {
    flex: 1,
    minWidth: 0,
    padding: isCompact ? SPACING.sm : SPACING.md,
    borderRadius: RADIUS.lg,
  } as const;
  const content = isCompact ? (
      <View style={{ gap: 2 }}>
        <AppText size="lg" heading weight="semibold" numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </AppText>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <AppText size="xs" tone="secondary" numberOfLines={2} style={{ flexShrink: 1 }}>
            {label}
          </AppText>
          {onPress ? <Icon name="chevron" size={12} color={colors.foregroundSecondary} /> : null}
        </View>
      </View>
  ) : (
      <View style={{ gap: 2 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          {dotColor ? (
            <View
              style={{
                width: STAT_TILE_DOT_SIZE,
                height: STAT_TILE_DOT_SIZE,
                borderRadius: STAT_TILE_DOT_SIZE / 2,
                backgroundColor: dotColor,
              }}
            />
          ) : null}
          {icon ? <Icon name={icon} size={STAT_TILE_ICON_SIZE} color={colors.foregroundSecondary} /> : null}
          <AppText size="xs" tone="secondary" numberOfLines={1} style={{ flexShrink: 1 }}>
            {label}
          </AppText>
          {onPress ? <Icon name="chevron" size={14} color={colors.foregroundSecondary} /> : null}
        </View>
        <AppText size="xl" heading weight="semibold" numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </AppText>
        {hint ? (
          <AppText size="xs" tone="secondary" numberOfLines={1}>
            {hint}
          </AppText>
        ) : null}
        {secondaryHint ? (
          <AppText size="xs" tone="secondary" numberOfLines={2}>
            {secondaryHint}
          </AppText>
        ) : null}
      </View>
  );
  return (
    <View style={isCompact ? { width: "33.33%" } : { flexGrow: 1, flexBasis: "50%" }}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          onPress={onPress}
          style={({ pressed }) => ({ ...tileStyle, backgroundColor: pressed ? colors.tonal : "transparent" })}
        >
          {content}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={accessibilityLabel} style={tileStyle}>
          {content}
        </View>
      )}
    </View>
  );
}
