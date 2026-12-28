import { storageLocationFillFraction } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { IconBadge } from "@/components/ui/icon-badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SwipeRowActions } from "@/components/ui/swipe-row-actions";
import { storageLocationFillLabel } from "@/features/storage/lib/storage-location-fill";
import { useTheme } from "@/hooks/use-theme";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { LIST_ROW_ICON_SIZE, LIST_ROW_MIN_HEIGHT } from "@/lib/constants/ui";
import type { StorageLocationRowProps } from "@/lib/interfaces/storage";
import { longPressProps } from "@/lib/long-press";
import { relativeTimeLabel } from "@/lib/relative-time-label";

export function StorageLocationRow({
  location,
  planCount,
  value,
  exactValue,
  onPress,
  onPressIn,
  onLongPress,
  longPressLabel,
}: StorageLocationRowProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const subtitle = storageLocationFillLabel(location, t, planCount);
  const fillFraction = storageLocationFillFraction(location);
  const lastUsed = location.lastUsedAt
    ? t("storage.usedAgo", { time: relativeTimeLabel(location.lastUsedAt, t, i18n.language) })
    : null;
  return (
    <SwipeRowActions
      moreAction={onLongPress ? { label: longPressLabel ?? t("listRow.moreActions"), onPress: onLongPress } : undefined}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[location.name, location.isPrivate ? t("storage.private") : null, subtitle, lastUsed, exactValue]
          .filter(Boolean)
          .join(", ")}
        onPress={onPress}
        onPressIn={onPressIn}
        {...longPressProps(onLongPress, longPressLabel)}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.md,
          minHeight: LIST_ROW_MIN_HEIGHT,
          paddingHorizontal: SCREEN_GUTTER,
          paddingVertical: SPACING.sm,
          backgroundColor: pressed ? colors.tonal : "transparent",
        })}
      >
        <IconBadge name="storage" size={LIST_ROW_ICON_SIZE} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
            <AppText weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
              {location.name}
            </AppText>
            {location.isPrivate ? <Icon name="lock" size={14} color={colors.foregroundSecondary} /> : null}
          </View>
          <AppText size="xs" tone="secondary" numberOfLines={1}>
            {subtitle}
          </AppText>
          {fillFraction != null ? (
            <View style={{ flexDirection: "row", paddingVertical: 2 }}>
              <ProgressBar fraction={fillFraction} />
            </View>
          ) : null}
          {lastUsed ? (
            <AppText size="xs" tone="secondary" numberOfLines={1}>
              {lastUsed}
            </AppText>
          ) : null}
        </View>
        <AppText weight="semibold" numberOfLines={1} style={{ flexShrink: 0 }}>
          {value}
        </AppText>
      </Pressable>
    </SwipeRowActions>
  );
}
