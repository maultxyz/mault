import {
  buyShareOfMarketPercent,
  describePricingTestSteps,
  FALLBACK_PRICING_RULE_ID,
  formatPriceInCurrency,
  marketplaceListingPrice,
  MISSING_PRICE_TEXT,
  sellPriceDirection,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { Surface } from "@/components/ui/surface";
import { useReleasedMarketplaces } from "@/features/business/api/use-marketplace-listings-enabled";
import { useTheme } from "@/hooks/use-theme";
import { PRICING_TEST_THUMBNAIL_WIDTH } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { absoluteUrl } from "@/lib/url";
import type { PricingTestResultProps, PricingTestStepRowProps } from "@/lib/interfaces/business";

function PricingTestStepRow({ label, value, isTotal = false }: PricingTestStepRowProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: SPACING.md }}
    >
      <AppText
        size={isTotal ? "base" : "sm"}
        weight={isTotal ? "semibold" : "regular"}
        tone={isTotal ? "default" : "secondary"}
        style={{ flex: 1 }}
      >
        {label}
      </AppText>
      <AppText size={isTotal ? "lg" : "sm"} weight={isTotal ? "semibold" : "regular"}>
        {value}
      </AppText>
    </View>
  );
}

export function PricingTestResult({
  pipeline,
  rules,
  fallbackRule,
  viewedRuleId,
  marketplacePricing,
}: PricingTestResultProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const marketplaces = useReleasedMarketplaces();
  const { example, currency, currentCurrency } = pipeline;
  if (!example) return null;
  const { sellPrice } = example;
  const money = (value: number) => formatPriceInCurrency(value, currency);
  const price = (value: number | null) => (value == null ? MISSING_PRICE_TEXT : money(value));
  const rule =
    example.ruleId === FALLBACK_PRICING_RULE_ID
      ? fallbackRule
      : (rules.find((entry) => entry.id === example.ruleId) ?? null);
  const ruleName =
    example.ruleId === FALLBACK_PRICING_RULE_ID ? t("business.pricingRules.everythingElse") : rule?.name;
  const steps = describePricingTestSteps(example, rule, {
    translate: (key, values) => t(`business.${key}`, values),
    formatPrice: money,
  });
  const note = example.hasFixedPrice
    ? t("business.pricingWorkspace.tester.fixedPrice")
    : !example.ruleId
      ? t("business.pricingWorkspace.tester.noRule")
      : viewedRuleId !== example.ruleId
        ? t("business.pricingWorkspace.tester.otherRule", { name: ruleName })
        : null;
  const direction = sellPriceDirection(example, currency !== currentCurrency);
  const changeText =
    direction === "same"
      ? t("business.pricingWorkspace.tester.noChange")
      : example.currentSellPrice == null
        ? t("business.pricingWorkspace.tester.newPrice")
        : [
            direction === "up" || direction === "down" ? t(`business.pricingWorkspace.tester.${direction}`) : null,
            t("business.pricingWorkspace.tester.was", {
              price: formatPriceInCurrency(example.currentSellPrice, currentCurrency),
            }),
          ]
            .filter(Boolean)
            .join(", ");
  const adjustedListings =
    marketplacePricing && sellPrice != null
      ? marketplaces.flatMap(({ key, name, listingCurrency }) => {
          const { adjustPercent } = marketplacePricing[key];
          return listingCurrency === currency && adjustPercent
            ? [{ key, name, price: marketplaceListingPrice(sellPrice, adjustPercent) }]
            : [];
        })
      : [];
  const buyShare = buyShareOfMarketPercent(example);
  const imageUrl = absoluteUrl(example.imageUrl);

  return (
    <Surface style={{ gap: SPACING.md }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
        <CardThumbnail imageUrl={imageUrl} width={PRICING_TEST_THUMBNAIL_WIDTH} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <AppText weight="semibold">{example.cardName}</AppText>
          <AppText size="xs" tone="secondary">
            {[
              example.setCode?.toUpperCase(),
              example.collectorNumber ? `#${example.collectorNumber}` : null,
              t(`business.pricingRules.conditions.${example.condition}`),
              example.isFoil ? t("cards.foil") : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </AppText>
        </View>
      </View>
      {note ? <Callout tone="info" title={note} /> : null}
      <View style={{ gap: SPACING.sm }}>
        {steps.map((step) => (
          <PricingTestStepRow key={step.key} label={step.label} value={price(step.price)} />
        ))}
      </View>
      <View style={{ gap: 2, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: SPACING.sm }}>
        <PricingTestStepRow label={t("business.pricingWorkspace.tester.sell")} value={price(sellPrice)} isTotal />
        <AppText size="xs" tone="secondary" style={{ textAlign: "right" }}>
          {changeText}
        </AppText>
      </View>
      <View style={{ gap: SPACING.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: SPACING.sm }}>
        {adjustedListings.map((listing) => (
          <PricingTestStepRow
            key={listing.key}
            label={t("business.pricingWorkspace.tester.listedAt", { marketplace: listing.name })}
            value={money(listing.price)}
          />
        ))}
        <PricingTestStepRow
          label={
            buyShare == null
              ? t("business.pricingWorkspace.tester.notBuying")
              : t("business.pricingWorkspace.tester.buy", { percent: buyShare })
          }
          value={example.buyPrice > 0 ? money(example.buyPrice) : MISSING_PRICE_TEXT}
        />
      </View>
    </Surface>
  );
}
