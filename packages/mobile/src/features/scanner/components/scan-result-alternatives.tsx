import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import { catalogPrintingLabel } from "@magic-vault/shared";
import { CardArt } from "@/components/cards/card-art";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { CAMERA_CONTROL_SIZE, SCAN_RESULT_ALTERNATIVE_ART_WIDTH } from "@/lib/constants/scanner";
import { CARD_THUMBNAIL_RADIUS, CONTROL_RADIUS, SPACING } from "@/lib/constants/theme";
import { DISABLED_OPACITY, PRESSED_OPACITY } from "@/lib/constants/ui";
import type { ScanResultAlternativesProps } from "@/lib/interfaces/scanner";
import { absoluteUrl } from "@/lib/url";

export function ScanResultAlternatives({ alternatives, disabled, onPick, onSearch }: ScanResultAlternativesProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  return (
    <View style={{ gap: SPACING.xs }}>
      <AppText size="xs" weight="medium" accessibilityRole="header" style={{ color: colors.onCamera }}>
        {t("scan.panel.alternativesTitle")}
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: SPACING.sm }}>
        {alternatives.map((card) => {
          const printing = catalogPrintingLabel(card);
          return (
            <Pressable
              key={`${card.id}:${card.lang ?? ""}`}
              accessibilityRole="button"
              accessibilityLabel={t("scan.panel.useAlternative", { name: card.name, printing })}
              accessibilityState={{ disabled }}
              disabled={disabled}
              onPress={() => onPick(card)}
              style={({ pressed }) => ({
                width: SCAN_RESULT_ALTERNATIVE_ART_WIDTH + SPACING.sm * 2,
                minHeight: CAMERA_CONTROL_SIZE,
                alignItems: "center",
                gap: SPACING.xs,
                opacity: disabled ? DISABLED_OPACITY : pressed ? PRESSED_OPACITY : 1,
              })}
            >
              <CardArt
                imageUrl={absoluteUrl(card.image?.small ?? card.image?.normal)}
                accessible={false}
                contentFit="cover"
                style={{
                  width: SCAN_RESULT_ALTERNATIVE_ART_WIDTH,
                  aspectRatio: CARD_ASPECT_RATIO,
                  borderRadius: CARD_THUMBNAIL_RADIUS,
                }}
              />
              <AppText size="2xs" numberOfLines={1} style={{ color: colors.onCamera }}>
                {card.set.toUpperCase()}
              </AppText>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("scan.panel.searchMatches")}
          accessibilityHint={t("scan.panel.searchMatchesHint")}
          onPress={onSearch}
          style={({ pressed }) => ({
            minWidth: CAMERA_CONTROL_SIZE,
            minHeight: CAMERA_CONTROL_SIZE,
            paddingHorizontal: SPACING.md,
            alignSelf: "center",
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.xs,
            borderRadius: CONTROL_RADIUS,
            backgroundColor: colors.onBrandSurface,
            opacity: pressed ? PRESSED_OPACITY : 1,
          })}
        >
          <Icon name="search" size={16} color={colors.onCamera} />
          <AppText size="sm" weight="semibold" style={{ color: colors.onCamera }}>
            {t("scan.panel.searchMatches")}
          </AppText>
        </Pressable>
      </ScrollView>
    </View>
  );
}
