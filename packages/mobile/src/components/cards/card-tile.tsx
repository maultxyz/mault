import { memo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardArt } from "@/components/cards/card-art";
import { FoilGradient } from "@/components/cards/foil-gradient";
import { FoilPill } from "@/components/cards/foil-pill";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { Pill } from "@/components/ui/pill";
import { PressableScale } from "@/components/ui/pressable-scale";
import { useTheme } from "@/hooks/use-theme";
import { CARD_ASPECT_RATIO, NO_EXTRA_CAPTIONS, NO_LISTED_MARKETPLACES } from "@/lib/constants/collections";
import { SET_COMPLETION_MISSING_CARD_OPACITY } from "@/lib/constants/set-completion";
import { FOIL_FRAME_WIDTH } from "@/lib/constants/ui";
import { CARD_ART_BADGE_RADIUS, CARD_ART_RADIUS, RADIUS, SPACING } from "@/lib/constants/theme";
import type { CardTileProps } from "@/lib/interfaces/ui";

export const CardTile = memo(function CardTile({
  name,
  caption,
  captionHighlight = null,
  extraCaptions = NO_EXTRA_CAPTIONS,
  imageUrl,
  placeholderUrl,
  isFoil = false,
  foilType = null,
  quantity,
  listedMarketplaceNames = NO_LISTED_MARKETPLACES,
  isReadyToList = false,
  reviewStatus = null,
  reroutedLabel = null,
  needsFinishChoice = false,
  needsTokenBack = false,
  isArtDimmed = false,
  selected = false,
  disabled = false,
  onPress,
  onPressIn,
  onLongPress,
}: CardTileProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const isAwaitingListing = isReadyToList && listedMarketplaceNames.length === 0;
  const hasTopLeftPills = isFoil || isAwaitingListing || listedMarketplaceNames.length > 0;
  const overlayInset = SPACING.xs + (isFoil ? FOIL_FRAME_WIDTH : 0);
  const accessibilityLabel = [
    name,
    captionHighlight?.accessibilityText ?? captionHighlight?.text,
    caption,
    ...extraCaptions,
    isFoil ? (foilType ?? t("cards.foil")) : null,
    quantity && quantity > 1 ? t("cards.quantity", { count: quantity }) : null,
    ...listedMarketplaceNames.map((marketplace) => t("cards.listedOnMarketplace", { marketplace })),
    isAwaitingListing ? t("cards.readyToList") : null,
    reviewStatus === "reviewed" ? t("cards.reviewed") : reviewStatus === "needsAttention" ? t("cards.needsReview") : null,
    reroutedLabel,
    needsFinishChoice ? t("finishChoice.badge") : null,
    needsTokenBack ? t("tokenBack.badge") : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <PressableScale
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }}
      accessibilityActions={onLongPress ? [{ name: "longpress", label: t("cards.cardActions") }] : undefined}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === "longpress") onLongPress?.();
      }}
      disabled={disabled || !onPress}
      onPress={onPress}
      onPressIn={onPressIn}
      onLongPress={onLongPress}
      style={{ flex: 1, minWidth: 0, gap: SPACING.xs }}
    >
      <View
        style={{
          width: "100%",
          aspectRatio: CARD_ASPECT_RATIO,
          borderRadius: CARD_ART_RADIUS,
          overflow: "hidden",
          backgroundColor: colors.muted,
          borderWidth: selected || reviewStatus === "needsAttention" ? 2 : 0,
          borderStyle: !selected && reviewStatus === "needsAttention" ? "dashed" : "solid",
          borderColor: selected ? colors.primary : colors.warningForeground,
          opacity: isArtDimmed ? SET_COMPLETION_MISSING_CARD_OPACITY : disabled ? 0.5 : 1,
        }}
      >
        {isFoil ? <FoilGradient borderRadius={CARD_ART_RADIUS} /> : null}
        {imageUrl ? (
          <CardArt
            imageUrl={imageUrl}
            placeholderUrl={placeholderUrl}
            style={
              isFoil
                ? { flex: 1, margin: FOIL_FRAME_WIDTH, borderRadius: CARD_ART_RADIUS - FOIL_FRAME_WIDTH, overflow: "hidden" }
                : { flex: 1 }
            }
            contentFit="cover"
          />
        ) : null}
        {!selected && (reviewStatus === "needsAttention" || reroutedLabel || needsFinishChoice || needsTokenBack) ? (
          <View
            accessible={false}
            style={{ position: "absolute", bottom: overlayInset, left: overlayInset, gap: SPACING.xs, alignItems: "flex-start" }}
          >
            {reroutedLabel ? <Pill tone="warning" icon="sorter" label={t("cards.rerouted")} floatsOverCardArt /> : null}
            {needsFinishChoice ? <Pill tone="warning" icon="sparkles" label={t("finishChoice.badge")} floatsOverCardArt /> : null}
            {needsTokenBack ? <Pill tone="warning" icon="multiCard" label={t("tokenBack.badge")} floatsOverCardArt /> : null}
            {reviewStatus === "needsAttention" ? <Pill tone="warning" icon="help" label={t("cards.needsCheck")} floatsOverCardArt /> : null}
          </View>
        ) : null}
        {selected ? (
          <View
            accessible={false}
            style={{
              position: "absolute",
              bottom: overlayInset,
              right: overlayInset,
              padding: 2,
              borderRadius: RADIUS.full,
              backgroundColor: colors.primary,
            }}
          >
            <Icon name="check" size={12} color={colors.primaryForeground} />
          </View>
        ) : null}
        {hasTopLeftPills ? (
          <View
            accessible={false}
            style={{ position: "absolute", top: overlayInset, left: overlayInset, maxWidth: "80%", gap: SPACING.xs }}
          >
            {isFoil ? <FoilPill foilType={foilType} floatsOverCardArt /> : null}
            {isAwaitingListing ? <Pill tone="info" icon="store" label={t("cards.readyToListShort")} floatsOverCardArt /> : null}
            {listedMarketplaceNames.map((marketplace) => (
              <Pill key={marketplace} tone="success" icon="store" label={marketplace} floatsOverCardArt />
            ))}
          </View>
        ) : null}
        {quantity && quantity > 1 ? (
          <View
            style={{
              position: "absolute",
              top: overlayInset,
              right: overlayInset,
              paddingHorizontal: SPACING.xs,
              borderRadius: CARD_ART_BADGE_RADIUS,
              backgroundColor: colors.card,
              opacity: 0.92,
            }}
          >
            <AppText size="2xs" weight="semibold" style={{ lineHeight: 16 }}>
              {`×${quantity}`}
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={{ minWidth: 0, paddingHorizontal: 2 }}>
        <AppText size="xs" weight="medium" numberOfLines={1}>
          {name}
        </AppText>
        <AppText size="xs" tone="secondary" numberOfLines={1}>
          {captionHighlight ? (
            <>
              <AppText size="xs" weight="semibold" tone={captionHighlight.tone}>
                {captionHighlight.text}
              </AppText>
              {caption ? " · " : ""}
            </>
          ) : null}
          {caption}
        </AppText>
        {extraCaptions.map((extraCaption) => (
          <AppText key={extraCaption} size="xs" tone="secondary" numberOfLines={1}>
            {extraCaption}
          </AppText>
        ))}
      </View>
    </PressableScale>
  );
});
