import { MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardArt } from "@/components/cards/card-art";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { CardImageFrame } from "@/features/cards/components/card-detail-art";
import { CardDetailStatusLine } from "@/features/cards/components/card-detail-status-line";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { CARD_DETAIL_HEADER_THUMB_WIDTH, CARD_DETAIL_STATUS_ICON_SIZE } from "@/lib/constants/cards";
import { SPACING } from "@/lib/constants/theme";
import type { CardDetailHeaderProps } from "@/lib/interfaces/cards";

export function CardDetailHeader({
  name,
  printing,
  subtitle,
  price,
  showsPrice,
  location,
  statuses,
  thumbnail,
}: CardDetailHeaderProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const pricing = usePricing();
  return (
    <View style={{ flexDirection: "row", gap: SPACING.lg, alignItems: "flex-start" }}>
      {thumbnail ? (
        <View style={{ width: CARD_DETAIL_HEADER_THUMB_WIDTH }}>
          <CardImageFrame onPress={thumbnail.onPress} accessibilityLabel={thumbnail.accessibilityLabel}>
            <CardArt
              imageUrl={thumbnail.imageUrl}
              placeholderUrl={thumbnail.placeholderUrl}
              accessible={false}
              style={{ flex: 1 }}
              contentFit="cover"
            />
          </CardImageFrame>
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0, gap: SPACING.xs }}>
        <AppText size="xl" heading weight="semibold" accessibilityRole="header">
          {name}
        </AppText>
        {printing ? (
          <AppText size="sm" weight="medium">
            {printing}
          </AppText>
        ) : null}
        {subtitle ? (
          <AppText size="sm" tone="secondary">
            {subtitle}
          </AppText>
        ) : null}
        <CardDetailStatusLine statuses={statuses} />
        {showsPrice ? (
          <AppText
            size="lg"
            heading
            weight="bold"
            accessibilityLabel={price != null ? undefined : t("priceTable.noPrice")}
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {price != null ? pricing.format(price) : MISSING_PRICE_TEXT}
          </AppText>
        ) : null}
        {location ? (
          <View
            accessible
            accessibilityLabel={location.accessibilityLabel ?? location.label}
            style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}
          >
            <Icon name={location.icon} size={CARD_DETAIL_STATUS_ICON_SIZE} color={colors.foregroundSecondary} />
            <AppText size="sm" tone="secondary" numberOfLines={1} style={{ flexShrink: 1 }}>
              {location.label}
            </AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}
