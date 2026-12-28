import { memo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ScanPhoto } from "@/components/cards/scan-photo";
import { AppText } from "@/components/ui/app-text";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { useTheme } from "@/hooks/use-theme";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { CARD_ART_RADIUS, RADIUS, SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";
import { longPressProps } from "@/lib/long-press";
import type { CollectionUnmatchedTileProps } from "@/lib/interfaces/collections";
import { absoluteUrl } from "@/lib/url";

export const CollectionUnmatchedTile = memo(function CollectionUnmatchedTile({
  entry,
  width,
  onOpen,
  onLongPress,
  isSelecting = false,
  isSelected = false,
  onToggleSelected,
}: CollectionUnmatchedTileProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const scannedAt = formatDateTime(entry.scannedAt, i18n.language);
  const imageUrl = absoluteUrl(entry.capturedImageUrl);
  const selects = isSelecting && !!onToggleSelected;
  return (
    <View style={{ width }}>
      <PressableScale
        accessibilityRole={selects ? "checkbox" : "button"}
        accessibilityLabel={
          selects
            ? t("unmatchedCards.selection.selectScan", { scannedAt })
            : t("collection.unmatchedTileLabel", { scannedAt })
        }
        accessibilityState={selects ? { checked: isSelected } : undefined}
        onPress={() => (selects ? onToggleSelected(entry.scanId) : onOpen(entry.scanId))}
        {...longPressProps(!selects && onLongPress ? () => onLongPress(entry) : undefined, t("cards.cardActions"))}
        style={{ flex: 1, minWidth: 0, gap: 6 }}
      >
        <View
          style={{
            width: "100%",
            aspectRatio: CARD_ASPECT_RATIO,
            borderRadius: CARD_ART_RADIUS,
            overflow: "hidden",
            backgroundColor: colors.muted,
            borderWidth: 2,
            borderColor: colors.destructive,
          }}
        >
          {imageUrl ? (
            <ScanPhoto imageUrl={imageUrl} />
          ) : null}
          <View
            style={{
              position: "absolute",
              top: SPACING.xs,
              left: SPACING.xs,
              padding: 2,
              borderRadius: RADIUS.full,
              backgroundColor: colors.destructiveStrong,
            }}
          >
            <Icon name="help" size={12} color={colors.onStatusStrong} />
          </View>
          {selects ? (
            <View style={{ position: "absolute", top: SPACING.xs, right: SPACING.xs }}>
              <CheckboxIndicator checked={isSelected} />
            </View>
          ) : null}
        </View>
        <View style={{ minWidth: 0, paddingHorizontal: 2 }}>
          <AppText size="xs" weight="medium" numberOfLines={1} style={{ color: colors.destructiveForeground }}>
            {t("collection.unmatchedTag")}
          </AppText>
          <AppText size="xs" tone="secondary" numberOfLines={1}>
            {scannedAt}
          </AppText>
        </View>
      </PressableScale>
    </View>
  );
});
