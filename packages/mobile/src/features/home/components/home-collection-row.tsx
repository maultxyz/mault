import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { Icon } from "@/components/ui/icon";
import { IconBadge } from "@/components/ui/icon-badge";
import { SwipeRowActions } from "@/components/ui/swipe-row-actions";
import { CollectionPreviewFan } from "@/features/collections/components/collection-preview-fan";
import { ValueChangeLine } from "@/features/collections/components/value-change-line";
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
  status,
  value,
  exactValue,
  change,
  changeAccessibilityLabel,
  shareLinksLabel,
  previewImageUrls = [],
  isScanTarget,
  isLive = false,
  checked,
  isSelected,
  onPress,
  onPressIn,
  onLongPress,
  longPressLabel,
  swipeDestructiveAction,
}: HomeCollectionRowProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const longPressHandlers = longPressProps(onLongPress, longPressLabel);
  return (
    <SwipeRowActions
      moreAction={onLongPress ? { label: longPressLabel ?? t("listRow.moreActions"), onPress: onLongPress } : undefined}
      destructiveAction={swipeDestructiveAction}
    >
        <Pressable
          accessibilityRole={checked === undefined ? "button" : "checkbox"}
          accessibilityState={checked === undefined ? (isSelected === undefined ? undefined : { selected: isSelected }) : { checked }}
          accessibilityLabel={[
            name,
            isPrivate ? t("collections.private") : null,
            shareLinksLabel,
            status,
            subtitle,
            exactValue ?? value,
            changeAccessibilityLabel,
          ]
            .filter(Boolean)
            .join(", ")}
          onPress={onPress}
          onPressIn={onPressIn}
          {...longPressHandlers}
          style={({ pressed }) => ({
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
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
              <View style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                <AppText weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {name}
                </AppText>
                {isPrivate ? <Icon name="lock" size={14} color={colors.foregroundSecondary} /> : null}
                {shareLinksLabel ? <Icon name="link" size={14} color={colors.foregroundSecondary} /> : null}
              </View>
              {value ? (
                <AppText weight="semibold" numberOfLines={1}>
                  {value}
                </AppText>
              ) : null}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
              <AppText size="xs" tone="secondary" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
                {status ? (
                  <AppText
                    size="xs"
                    weight="medium"
                    style={{ color: isLive ? colors.warningForeground : colors.primaryText }}
                  >
                    {status}
                  </AppText>
                ) : null}
                {status ? ` · ${subtitle}` : subtitle}
              </AppText>
              {change ? (
                <View style={{ flexShrink: 0 }}>
                  <ValueChangeLine change={change} />
                </View>
              ) : null}
            </View>
          </View>
        </Pressable>
    </SwipeRowActions>
  );
}
