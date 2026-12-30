import { storageLocationFillFraction } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SwipeRowActions } from "@/components/ui/swipe-row-actions";
import { storageLocationFillLabel } from "@/features/storage/lib/storage-location-fill";
import { useTheme } from "@/hooks/use-theme";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { STORAGE_ROW_FILL_BAR_WIDTH } from "@/lib/constants/storage";
import { LIST_ROW_MIN_HEIGHT } from "@/lib/constants/ui";
import type { StorageLocationRowProps } from "@/lib/interfaces/storage";
import { longPressProps } from "@/lib/long-press";
import { relativeTimeLabel } from "@/lib/relative-time-label";

export function StorageLocationRow({
  location,
  showsLastUsed,
  value,
  exactValue,
  onPress,
  isSelected,
  onPressIn,
  onLongPress,
  longPressLabel,
}: StorageLocationRowProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const fillLabel = storageLocationFillLabel(location, t);
  const fillFraction = storageLocationFillFraction(location);
  const lastUsed =
    showsLastUsed && location.lastUsedAt
      ? t("storage.usedAgo", { time: relativeTimeLabel(location.lastUsedAt, t, i18n.language) })
      : null;
  const subtitle = [fillLabel, lastUsed].filter(Boolean).join(" · ");
  return (
    <SwipeRowActions
      moreAction={onLongPress ? { label: longPressLabel ?? t("listRow.moreActions"), onPress: onLongPress } : undefined}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={isSelected === undefined ? undefined : { selected: isSelected }}
        accessibilityLabel={[location.name, location.isPrivate ? t("storage.private") : null, subtitle, exactValue]
          .filter(Boolean)
          .join(", ")}
        onPress={onPress}
        onPressIn={onPressIn}
        {...longPressProps(onLongPress, longPressLabel)}
        style={({ pressed }) => ({
          justifyContent: "center",
          gap: SPACING.xs,
          minHeight: LIST_ROW_MIN_HEIGHT,
          paddingHorizontal: SCREEN_GUTTER,
          paddingVertical: SPACING.sm,
          backgroundColor: pressed ? colors.tonal : "transparent",
        })}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
          <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
            <AppText weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
              {location.name}
            </AppText>
            {location.isPrivate ? <Icon name="lock" size={14} color={colors.foregroundSecondary} /> : null}
          </View>
          <AppText weight="semibold" numberOfLines={1} style={{ flexShrink: 0 }}>
            {value}
          </AppText>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
          <AppText size="xs" tone="secondary" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
            {subtitle}
          </AppText>
          {fillFraction != null ? (
            <View style={{ flexDirection: "row", width: STORAGE_ROW_FILL_BAR_WIDTH }}>
              <ProgressBar fraction={fillFraction} />
            </View>
          ) : null}
        </View>
      </Pressable>
    </SwipeRowActions>
  );
}
