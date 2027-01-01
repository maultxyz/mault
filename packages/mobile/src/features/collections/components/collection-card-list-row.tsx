import { memo } from "react";
import { cardReviewStatus, conditionBadgeGrade, hasAlternativeMatches, MISSING_PRICE_TEXT, unresolvedFinishOptions, needsTokenBackChoice } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { CardRow } from "@/components/cards/card-row";
import { useConditionScale } from "@/hooks/use-condition-grades";
import { cardThumbnailUrl } from "@/lib/card-art";
import type { CollectionCardListRowProps } from "@/lib/interfaces/collections";

export const CollectionCardListRow = memo(function CollectionCardListRow({
  item,
  pricing,
  sellPrice,
  onOpen,
  onPrefetch,
  onShowActions,
  showsFinishPrompts = false,
  showsTokenBackPrompts = false,
  isSelecting = false,
  isSelected = false,
  onToggleSelected,
}: CollectionCardListRowProps) {
  const { t } = useTranslation();
  const conditionScale = useConditionScale();
  const price = pricing.priceOf(item.card, { isFoil: item.isFoil, foilType: item.foilType, stamp: item.stamp }, item.condition);
  const needsReview =
    cardReviewStatus({
      hasAlternatives: hasAlternativeMatches(item),
      lowConfidenceMatch: !!item.lowConfidenceMatch,
      wasCorrected: !!item.corrected,
      isReviewed: !!item.reviewed,
    }) === "needsAttention";
  return (
    <CardRow
      name={item.card.name}
      subtitle={[
        `${item.card.set.toUpperCase()} #${item.card.collectorNumber}`,
        item.isFoil ? (item.foilType ?? t("cardDetail.foil")) : null,
        conditionBadgeGrade(item, conditionScale),
      ]
        .filter(Boolean)
        .join(" · ")}
      imageUrl={cardThumbnailUrl(item.card.image)}
      quantity={item.quantity}
      price={price != null ? pricing.format(price) : MISSING_PRICE_TEXT}
      sellPrice={sellPrice != null ? pricing.format(sellPrice) : null}
      lowConfidence={needsReview}
      needsFinishChoice={showsFinishPrompts && unresolvedFinishOptions(item.card, item).length > 0}
      needsTokenBack={showsTokenBackPrompts && needsTokenBackChoice(item)}
      checked={isSelecting ? isSelected : undefined}
      onPress={() => (isSelecting ? onToggleSelected?.(item) : onOpen(item.scanId))}
      onPressIn={isSelecting ? undefined : () => onPrefetch(item.scanId)}
      onLongPress={isSelecting ? undefined : () => onShowActions(item)}
      longPressLabel={t("collections.actions")}
    />
  );
});
