import { formatPriceInCurrency, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list-row";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { PricingAttentionRowProps } from "@/lib/interfaces/business";

export function PricingAttentionRow({
  entry,
  view,
  reason,
  isResolving,
  onApprove,
  onKeep,
}: PricingAttentionRowProps) {
  const { t } = useTranslation();
  const { scanId, collectionGuid, previousPrice, nextPrice, currency } = entry;
  const priceText = (price: number | null) =>
    price == null ? MISSING_PRICE_TEXT : formatPriceInCurrency(price, currency);
  const prices = { before: priceText(previousPrice), after: priceText(nextPrice) };
  const lines = [
    [
      entry.setCode?.toUpperCase(),
      entry.collectorNumber ? `#${entry.collectorNumber}` : null,
      entry.condition
        ? t(`business.pricingRules.conditions.${entry.condition}`, { defaultValue: entry.condition })
        : null,
      entry.isFoil ? t("cards.foil") : null,
    ]
      .filter(Boolean)
      .join(" · "),
    view === "held" ? t("business.pricingReview.heldLine", prices) : null,
    view === "atLimit" ? t("business.pricingReview.limitLine", prices) : null,
    reason,
  ].filter(Boolean);
  return (
    <View>
      <ListRow
        title={entry.cardName}
        subtitle={lines.join("\n")}
        subtitleNumberOfLines={lines.length + 1}
        onPress={() => router.push({ pathname: "/card/[scanId]", params: { scanId, guid: collectionGuid } })}
      />
      {view === "held" ? (
        <View
          style={{
            flexDirection: "row",
            gap: SPACING.sm,
            paddingHorizontal: SCREEN_GUTTER,
            paddingBottom: SPACING.md,
          }}
        >
          <Button
            label={t("business.pricingWorkspace.held.keep")}
            accessibilityLabel={t("business.pricingWorkspace.held.keepCard", { name: entry.cardName })}
            variant="secondary"
            style={{ flex: 1 }}
            disabled={isResolving}
            onPress={onKeep}
          />
          <Button
            label={t("business.pricingWorkspace.held.approve")}
            accessibilityLabel={t("business.pricingWorkspace.held.approveCard", { name: entry.cardName })}
            style={{ flex: 1 }}
            disabled={isResolving}
            onPress={onApprove}
          />
        </View>
      ) : null}
    </View>
  );
}
