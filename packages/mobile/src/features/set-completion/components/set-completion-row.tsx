import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { completionPercent, formatCompletionPercent, isSetComplete } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { ProgressBar } from "@/components/ui/progress-bar";
import { IconBadge } from "@/components/ui/icon-badge";
import { CollectionPreviewFan } from "@/features/collections/components/collection-preview-fan";
import { useTheme } from "@/hooks/use-theme";
import { LIBRARY_PREVIEW_FAN_WIDTH } from "@/lib/constants/library";
import { SET_COMPLETION_MISSING_CARD_OPACITY } from "@/lib/constants/set-completion";
import { SPACING } from "@/lib/constants/theme";
import { LIST_ROW_ICON_SIZE } from "@/lib/constants/ui";
import { absoluteUrl } from "@/lib/url";
import type { SetCompletionRowProps } from "@/lib/interfaces/set-completion";

export const SetCompletionRow = memo(function SetCompletionRow({ set, onPress }: SetCompletionRowProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const percent = t("setCompletion.percent", {
    percent: formatCompletionPercent(completionPercent(set.ownedCount, set.cardCount), i18n.language),
  });
  const progress = t("setCompletion.progress", { owned: set.ownedCount, total: set.cardCount });
  const code = set.code.toUpperCase();
  const completeLabel = isSetComplete(set) ? t("setCompletion.status.complete") : null;
  const previewImageUrls = set.previewImages.flatMap((image) => absoluteUrl(image) ?? []);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[set.name, percent, completeLabel, code, progress].filter(Boolean).join(", ")}
      onPress={() => onPress(set.code)}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.md,
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.md,
        backgroundColor: pressed ? colors.tonal : "transparent",
      })}
    >
      <View
        style={{
          width: Math.max(LIST_ROW_ICON_SIZE, LIBRARY_PREVIEW_FAN_WIDTH),
          alignItems: "center",
          opacity: set.ownedCount === 0 ? SET_COMPLETION_MISSING_CARD_OPACITY : 1,
        }}
      >
        {previewImageUrls.length > 0 ? (
          <CollectionPreviewFan imageUrls={previewImageUrls} />
        ) : (
          <IconBadge name="collections" tone="neutral" size={LIST_ROW_ICON_SIZE} />
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: SPACING.sm }}>
          <AppText weight="medium" numberOfLines={1} style={{ flex: 1 }}>
            {set.name}
          </AppText>
          <AppText weight="semibold">{percent}</AppText>
        </View>
        <View style={{ flexDirection: "row" }}>
          <ProgressBar fraction={set.ownedCount / Math.max(set.cardCount, 1)} />
        </View>
        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <AppText size="xs" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
            {completeLabel ? (
              <AppText size="xs" weight="medium" style={{ color: colors.successForeground }}>
                {completeLabel}
              </AppText>
            ) : null}
            {completeLabel ? ` · ${code}` : code}
          </AppText>
          <AppText size="xs" tone="secondary">
            {progress}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
});
