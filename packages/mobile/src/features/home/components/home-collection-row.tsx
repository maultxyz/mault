import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { Icon } from "@/components/ui/icon";
import { IconBadge } from "@/components/ui/icon-badge";
import { SwipeRowActions } from "@/components/ui/swipe-row-actions";
import { CollectionPreviewFan } from "@/features/collections/components/collection-preview-fan";
import { longPressProps } from "@/lib/long-press";
import { useTheme } from "@/hooks/use-theme";
import { LIBRARY_PREVIEW_FAN_WIDTH } from "@/lib/constants/library";
import { SPACING } from "@/lib/constants/theme";
import { LIST_ROW_ICON_SIZE, LIST_ROW_MIN_HEIGHT } from "@/lib/constants/ui";
import type { HomeCollectionRowProps } from "@/lib/interfaces/ui";

export function HomeCollectionRow({
  name,
  isPrivate = false,
  subtitle,
  caption,
  value,
  exactValue,
  trailing,
  trailingAccessibilityLabel,
  previewImageUrls = [],
  isScanTarget,
  isLive = false,
  checked,
  onPress,
  onPressIn,
  onLongPress,
  longPressLabel,
  swipeDestructiveAction,
  sideAction,
}: HomeCollectionRowProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const longPressHandlers = longPressProps(onLongPress, longPressLabel);
  return (
    <SwipeRowActions
      moreAction={onLongPress ? { label: longPressLabel ?? t("listRow.moreActions"), onPress: onLongPress } : undefined}
      destructiveAction={swipeDestructiveAction}
    >
      <View style={{ flexDirection: "row", alignItems: "center", paddingRight: sideAction ? SPACING.sm : 0 }}>
        <Pressable
          accessibilityRole={checked === undefined ? "button" : "checkbox"}
          accessibilityState={checked === undefined ? undefined : { checked }}
          accessibilityLabel={[
            name,
            isPrivate ? t("collections.private") : null,
            subtitle,
            caption,
            trailing ? trailingAccessibilityLabel : (exactValue ?? value),
          ]
            .filter(Boolean)
            .join(", ")}
          onPress={onPress}
          onPressIn={onPressIn}
          {...longPressHandlers}
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.md,
            minHeight: LIST_ROW_MIN_HEIGHT,
            paddingHorizontal: SPACING.lg,
            paddingVertical: SPACING.sm,
            backgroundColor: pressed ? colors.tonal : "transparent",
          })}
        >
          {checked === undefined ? null : <CheckboxIndicator checked={checked} />}
          <View style={{ width: Math.max(LIST_ROW_ICON_SIZE, LIBRARY_PREVIEW_FAN_WIDTH), alignItems: "center" }}>
            {previewImageUrls.length > 0 && !isLive ? (
              <CollectionPreviewFan imageUrls={previewImageUrls} />
            ) : (
              <IconBadge
                name={isLive ? "live" : isScanTarget ? "scan" : "collections"}
                tone={isLive ? "warning" : isScanTarget ? "primary" : "neutral"}
                size={LIST_ROW_ICON_SIZE}
              />
            )}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
              <AppText weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
                {name}
              </AppText>
              {isPrivate ? <Icon name="lock" size={14} color={colors.foregroundSecondary} /> : null}
            </View>
            <AppText size="xs" tone="secondary" numberOfLines={1}>
              {subtitle}
            </AppText>
            {caption ? (
              <AppText size="xs" tone="secondary" numberOfLines={1}>
                {caption}
              </AppText>
            ) : null}
          </View>
          {trailing ??
            (value ? (
              <AppText weight="semibold" numberOfLines={1}>
                {value}
              </AppText>
            ) : null)}
        </Pressable>
        {sideAction}
      </View>
    </SwipeRowActions>
  );
}
