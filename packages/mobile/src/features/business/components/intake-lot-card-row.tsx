import { MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { Icon } from "@/components/ui/icon";
import { SwipeRowActions } from "@/components/ui/swipe-row-actions";
import { IntakeOfferEditStrip } from "@/features/business/components/intake-offer-edit-strip";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { cardThumbnailUrl } from "@/lib/card-art";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { LIST_ROW_MIN_HEIGHT, MIN_TOUCH_TARGET, PRESSED_OPACITY } from "@/lib/constants/ui";
import type { IntakeLotCardRowProps } from "@/lib/interfaces/business";

export function IntakeLotCardRow({
  card,
  amountMode,
  showsMarket,
  buylistOffer,
  isEditing,
  checked,
  onPress,
  onStartEdit,
  onCancelEdit,
  onSaveOffer,
  onRemove,
}: IntakeLotCardRowProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const { format } = usePricing();
  const isSelecting = checked !== undefined;
  const printing = [
    `${card.card.set.toUpperCase()}${card.card.collectorNumber ? ` #${card.card.collectorNumber}` : ""}`,
    card.condition,
    card.isFoil ? (card.foilType ?? t("business.picks.walk.foil")) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const marketText = card.marketPrice != null ? format(card.marketPrice) : MISSING_PRICE_TEXT;
  const amount = amountMode === "showCost" ? card.acquisitionCost : card.offer;
  const amountText = amount != null ? format(amount) : MISSING_PRICE_TEXT;
  const showsAmount = amountMode !== "none";
  const belowMinimumText = card.belowMinimum && amountMode !== "showCost" ? t("business.intake.belowMinimumRow") : null;
  const marketLabel = showsMarket ? `${t("business.intake.marketShort")}: ${marketText}` : null;

  const details = (
    <Pressable
      accessibilityRole={isSelecting ? "checkbox" : "button"}
      accessibilityState={isSelecting ? { checked } : undefined}
      accessibilityLabel={[
        card.card.name,
        printing,
        marketLabel,
        showsAmount && amountMode !== "editOffer"
          ? `${t(amountMode === "showCost" ? "business.intake.costShort" : "business.intake.offerShort")}: ${amountText}`
          : null,
        belowMinimumText,
      ]
        .filter(Boolean)
        .join(", ")}
      accessibilityHint={isSelecting ? undefined : t("business.intake.openCardHint")}
      accessibilityActions={onRemove && !isSelecting ? [{ name: "remove", label: t("business.intake.removeCard") }] : undefined}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === "remove") onRemove?.();
      }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.md,
        paddingVertical: SPACING.sm,
        paddingLeft: SCREEN_GUTTER,
        opacity: pressed ? PRESSED_OPACITY : 1,
      })}
    >
      {isSelecting ? <CheckboxIndicator checked={!!checked} /> : null}
      <CardThumbnail imageUrl={cardThumbnailUrl(card.card.image)} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <AppText
          weight="medium"
          numberOfLines={1}
          tone={card.belowMinimum && amountMode !== "showCost" ? "secondary" : undefined}
        >
          {card.card.name}
        </AppText>
        <AppText size="xs" tone="secondary" numberOfLines={1}>
          {printing}
        </AppText>
        {marketLabel || belowMinimumText ? (
          <AppText size="xs" tone="secondary" numberOfLines={1} style={{ fontVariant: ["tabular-nums"] }}>
            {[marketLabel, belowMinimumText].filter(Boolean).join(" · ")}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );

  const amountCell =
    !showsAmount ? (
      <View style={{ width: SCREEN_GUTTER }} />
    ) : amountMode === "editOffer" && !isSelecting ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[
          `${t("business.intake.offerShort")}: ${amountText}`,
          card.hasManualOffer ? t("business.intake.offerSetByHand") : null,
        ]
          .filter(Boolean)
          .join(", ")}
        accessibilityHint={t("business.intake.editOfferHint", { name: card.card.name })}
        accessibilityState={{ expanded: isEditing }}
        onPress={isEditing ? onCancelEdit : onStartEdit}
        style={({ pressed }) => ({
          minHeight: MIN_TOUCH_TARGET,
          minWidth: MIN_TOUCH_TARGET,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: SPACING.xs,
          paddingLeft: SPACING.sm,
          paddingRight: SCREEN_GUTTER,
          opacity: pressed ? PRESSED_OPACITY : 1,
        })}
      >
        <AppText weight="semibold" style={{ fontVariant: ["tabular-nums"] }}>
          {amountText}
        </AppText>
        <Icon name="edit" size={14} color={card.hasManualOffer ? colors.primary : colors.mutedForeground} />
      </Pressable>
    ) : (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ paddingLeft: SPACING.sm, paddingRight: SCREEN_GUTTER }}
      >
        <AppText weight="semibold" style={{ fontVariant: ["tabular-nums"] }}>
          {amountText}
        </AppText>
      </View>
    );

  const row = (
    <View style={{ backgroundColor: colors.card }}>
      <View style={{ flexDirection: "row", alignItems: "center", minHeight: LIST_ROW_MIN_HEIGHT }}>
        {details}
        {amountCell}
      </View>
      {isEditing && !isSelecting ? (
        <IntakeOfferEditStrip card={card} buylistOffer={buylistOffer} onCancel={onCancelEdit} onSave={onSaveOffer} />
      ) : null}
    </View>
  );

  return onRemove && !isSelecting && !isEditing ? (
    <SwipeRowActions destructiveAction={{ label: t("business.intake.removeCard"), onPress: onRemove }}>
      {row}
    </SwipeRowActions>
  ) : (
    row
  );
}
