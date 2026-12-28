import { memo } from "react";
import {
  cardReviewStatus,
  hasAlternativeMatches,
  isUnexpectedScanRoute,
  MISSING_PRICE_TEXT,
  priceChangeSinceScan,
  scanRouteReasonMessage,
  unresolvedFinishOptions,
  needsTokenBackChoice,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardTile } from "@/components/cards/card-tile";
import { cardTileArtSources } from "@/lib/card-art";
import { listedMarketplaceNames } from "@/features/cards/lib/marketplace-listings";
import type { CollectionCardTileProps } from "@/lib/interfaces/collections";

export const CollectionCardTile = memo(function CollectionCardTile({
  item,
  width,
  pricing,
  hasPricing = true,
  onOpen,
  onPrefetch,
  onShowActions,
  showsListingState = false,
  showsRouteReasons = false,
  showsPriceChangeSinceScan = false,
  showsFinishPrompts = false,
  showsTokenBackPrompts = false,
  isSelecting = false,
  isSelected = false,
  onToggleSelected,
}: CollectionCardTileProps) {
  const { t } = useTranslation();
  const reroutedMessage =
    showsRouteReasons && !item.isBinEmptied && isUnexpectedScanRoute(item.routeReason) && item.routeReason
      ? scanRouteReasonMessage(item.routeReason, item.binNumber)
      : null;
  const finish = { isFoil: item.isFoil, foilType: item.foilType, stamp: item.stamp };
  const price = pricing.priceOf(item.card, finish, item.condition);
  const priceAtScan = showsPriceChangeSinceScan ? pricing.priceAtScanOf(item.card, finish, item.condition) : null;
  const changeSinceScan = priceChangeSinceScan(priceAtScan, price);
  const reviewStatus = cardReviewStatus({
    hasAlternatives: hasAlternativeMatches(item),
    lowConfidenceMatch: !!item.lowConfidenceMatch,
    wasCorrected: !!item.corrected,
    isReviewed: !!item.reviewed,
  });
  return (
    <View style={{ width }}>
      <CardTile
        name={item.card.name}
        caption={
          price != null
            ? pricing.format(price)
            : hasPricing
              ? MISSING_PRICE_TEXT
              : `${item.card.set.toUpperCase()} #${item.card.collectorNumber}`
        }
        captionHighlight={
          changeSinceScan && priceAtScan != null
            ? {
                text: changeSinceScan.percentLabel,
                tone: changeSinceScan.direction === "up" ? "success" : "destructive",
                accessibilityText: t("priceTable.priceChangeSinceScan", {
                  change: changeSinceScan.percentLabel,
                  price: pricing.format(priceAtScan),
                }),
              }
            : null
        }
        {...cardTileArtSources(item.card.image)}
        isFoil={item.isFoil}
        foilType={item.foilType}
        quantity={item.quantity}
        listedMarketplaceNames={listedMarketplaceNames(showsListingState ? item.marketplaceListings : null)}
        isReadyToList={showsListingState && item.isReadyToList}
        reviewStatus={reviewStatus}
        reroutedLabel={reroutedMessage ? t(`cards.routeReason.${reroutedMessage.key}`, reroutedMessage.values) : null}
        needsFinishChoice={showsFinishPrompts && unresolvedFinishOptions(item.card, item).length > 0}
        needsTokenBack={showsTokenBackPrompts && needsTokenBackChoice(item)}
        selected={isSelected}
        onPress={() => (isSelecting ? onToggleSelected?.(item) : onOpen(item.scanId))}
        onPressIn={isSelecting ? undefined : () => onPrefetch(item.scanId)}
        onLongPress={isSelecting ? undefined : () => onShowActions(item)}
      />
    </View>
  );
});
