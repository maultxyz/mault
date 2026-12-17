import { MISSING_PRICE_TEXT, priceLabelDetailText } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { ListRow } from "@/components/ui/list-row";
import type { PriceLabelCardRowProps } from "@/lib/interfaces/price-labels";

export function PriceLabelCardRow({
  item,
  isSelected,
  showsPrices,
  formatLabelPrice,
  foilLabel,
  onToggle,
  onEditPrice,
}: PriceLabelCardRowProps) {
  const { t } = useTranslation();
  const { card, labelPrice, hasCustomPrice } = item;
  const priceText = labelPrice === null ? MISSING_PRICE_TEXT : formatLabelPrice(labelPrice);
  const subtitle = [priceLabelDetailText(card, foilLabel), card.storageCode].filter(Boolean).join(" · ");
  return (
    <ListRow
      title={card.name}
      subtitle={subtitle}
      leading={<CheckboxIndicator checked={isSelected} />}
      checked={isSelected}
      accessibilityHint={t("business.priceLabels.cards.include")}
      onPress={onToggle}
      rightIsInteractive={showsPrices}
      right={
        showsPrices ? (
          <Button
            size="sm"
            variant={hasCustomPrice ? "primary" : "secondary"}
            label={priceText}
            accessibilityLabel={t(
              hasCustomPrice ? "business.priceLabels.cards.customPriceFor" : "business.priceLabels.cards.labelPriceFor",
              {
                name: card.name,
                price: labelPrice === null ? t("business.priceLabels.cards.noPrice") : priceText,
              },
            )}
            accessibilityHint={t("business.priceLabels.cards.editPriceHint")}
            onPress={onEditPrice}
          />
        ) : undefined
      }
    />
  );
}
