import { MISSING_PRICE_TEXT, orderLineConditionGrade, orderLineLabel } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { FoilPill } from "@/components/cards/foil-pill";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { SwipeRowActions } from "@/components/ui/swipe-row-actions";
import { pickPlaceTitle, pickWalkSpotLabel } from "@/features/business/lib/pick-walk-labels";
import { useConditionScale } from "@/hooks/use-condition-grades";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { cardThumbnailUrl } from "@/lib/card-art";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { LIST_ROW_MIN_HEIGHT } from "@/lib/constants/ui";
import type { OrderLineRowProps } from "@/lib/interfaces/business";

export function OrderLineRow({ line, copies, pickedCount, isOpen, onOpenActions }: OrderLineRowProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const { format } = usePricing();
  const conditionScale = useConditionScale();
  const firstCopy = copies[0];
  const isShort = isOpen && line.allocations.length < line.quantity;
  const isDone = isOpen && line.quantity > 0 && pickedCount >= line.quantity;
  const name = line.name || orderLineLabel(line);
  const printing = [
    (line.setCode ?? line.setName)?.toUpperCase(),
    line.collectorNumber ? `#${line.collectorNumber}` : null,
    orderLineConditionGrade(line, conditionScale),
    line.language?.toUpperCase(),
    line.orderRef ? t("business.picks.walk.orderRef", { order: line.orderRef }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const location = firstCopy
    ? [
        `${pickPlaceTitle(firstCopy, t)}, ${pickWalkSpotLabel(firstCopy, t)}`,
        copies.length > 1 ? t("business.order.moreSpots", { count: copies.length - 1 }) : null,
      ]
        .filter(Boolean)
        .join(" ")
    : null;
  const price = line.unitPrice == null ? MISSING_PRICE_TEXT : format(line.unitPrice);
  const progress = isOpen
    ? t("business.order.linePicked", { picked: pickedCount, quantity: line.quantity })
    : t("business.order.lineQuantity", { count: line.quantity });
  const showsProgress = !isOpen || isShort || isDone || line.quantity > 1;
  const shortLabel = isShort ? t("business.order.inStock", { count: line.allocations.length }) : null;
  const priceLabel = line.unitPrice == null ? t("business.order.noPrice") : price;

  const row = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.md,
        minHeight: LIST_ROW_MIN_HEIGHT,
        paddingLeft: SCREEN_GUTTER,
        paddingRight: onOpenActions ? SPACING.xs : SCREEN_GUTTER,
        paddingVertical: SPACING.sm,
      }}
    >
      <View
        accessible
        accessibilityLabel={[
          name,
          printing,
          line.isFoil ? t("business.picks.walk.foil") : null,
          priceLabel,
          progress,
          shortLabel,
          location,
        ]
          .filter(Boolean)
          .join(", ")}
        style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: SPACING.md }}
      >
        <CardThumbnail imageUrl={cardThumbnailUrl(firstCopy?.card.image)} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
            <AppText weight="medium" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
              {name}
            </AppText>
            <AppText weight="semibold" numberOfLines={1} style={{ flexShrink: 0 }}>
              {price}
            </AppText>
          </View>
          {printing || line.isFoil ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              {printing ? (
                <AppText size="xs" tone="secondary" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {printing}
                </AppText>
              ) : null}
              {line.isFoil ? <FoilPill /> : null}
            </View>
          ) : null}
          {location ? (
            <AppText size="xs" weight="semibold" tone="primary" numberOfLines={1}>
              {location}
            </AppText>
          ) : null}
          {showsProgress ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
            {isDone ? <Icon name="success" size={14} color={colors.successForeground} /> : null}
            {isShort ? <Icon name="warning" size={14} color={colors.warningForeground} /> : null}
            <AppText size="xs" tone={isShort ? "warning" : isDone ? "success" : "secondary"} numberOfLines={1} style={{ flexShrink: 1 }}>
              {[progress, shortLabel].filter(Boolean).join(" · ")}
            </AppText>
          </View>
          ) : null}
        </View>
      </View>
      {onOpenActions ? (
        <IconButton
          icon="more"
          variant="plain"
          accessibilityLabel={t("business.order.lineActions", { name })}
          onPress={onOpenActions}
        />
      ) : null}
    </View>
  );

  if (!onOpenActions) return row;
  return (
    <SwipeRowActions moreAction={{ label: t("listRow.moreActions"), onPress: onOpenActions }}>{row}</SwipeRowActions>
  );
}
