import { CardImage } from "@/components/card-image";
import { CardImagePreview } from "@/components/card-image-preview";
import { MissingPrice } from "@/components/missing-price";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { useReleasedMarketplaces } from "@/features/business/api/use-marketplace-listings-enabled";
import type { PricingTestResultProps, PricingTestStepProps } from "@/lib/interfaces/business";
import {
  buyShareOfMarketPercent,
  describePricingTestSteps,
  FALLBACK_PRICING_RULE_ID,
  formatPriceInCurrency,
  marketplaceListingPrice,
  sellPriceDirection,
} from "@magic-vault/shared";
import { IconArrowDownRight, IconArrowUpRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

function TestStep({ label, value, valueKey }: PricingTestStepProps) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className="min-w-0 text-xs text-foreground/70">{label}</dt>
      <dd
        key={valueKey}
        className="shrink-0 text-sm tabular-nums animate-in fade-in duration-300 motion-reduce:animate-none"
      >
        {value}
      </dd>
    </div>
  );
}

export function PricingTestResult({
  example,
  currency,
  currentCurrency,
  rule,
  viewedRuleId,
  marketplacePricing,
}: PricingTestResultProps) {
  const { t } = useTranslation("business");
  const money = (value: number) => formatPriceInCurrency(value, currency);
  const price = (value: number | null) => (value == null ? <MissingPrice /> : money(value));
  const { sellPrice } = example;
  const marketplaces = useReleasedMarketplaces();
  const adjustedListings =
    marketplacePricing && sellPrice != null
      ? marketplaces.flatMap(({ key, name, listingCurrency }) => {
          const { adjustPercent } = marketplacePricing[key];
          return listingCurrency === currency && adjustPercent
            ? [{ key, name, price: marketplaceListingPrice(sellPrice, adjustPercent) }]
            : [];
        })
      : [];
  const ruleName =
    example.ruleId === FALLBACK_PRICING_RULE_ID ? t("pricingRules.everythingElse") : rule?.name;
  const direction = sellPriceDirection(example, currency !== currentCurrency);
  const DirectionIcon = direction === "up" ? IconArrowUpRight : IconArrowDownRight;
  const buyShare = buyShareOfMarketPercent(example);
  const steps = describePricingTestSteps(example, rule, {
    translate: (key, values) => t(key, values),
    formatPrice: money,
  });
  const note = example.hasFixedPrice
    ? t("pricingWorkspace.tester.fixedPrice")
    : !example.ruleId
      ? t("pricingWorkspace.tester.noRule")
      : viewedRuleId && viewedRuleId !== example.ruleId
        ? t("pricingWorkspace.tester.otherRule", { name: ruleName })
        : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <CardImagePreview image={{ small: example.imageUrl }} name={example.cardName} side="left">
          <span className="block aspect-[5/7] w-12 overflow-hidden rounded-sm">
            <CardImage src={example.imageUrl ?? undefined} alt="" />
          </span>
        </CardImagePreview>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-sm font-semibold text-pretty">{example.cardName}</p>
          <p className="flex flex-wrap items-center gap-1 text-xs text-foreground/70">
            {[
              example.setCode?.toUpperCase(),
              example.collectorNumber && `#${example.collectorNumber}`,
              t(`pricingRules.conditions.${example.condition}`),
            ]
              .filter(Boolean)
              .join(" · ")}
            {example.isFoil && <FoilFinishBadge />}
          </p>
        </div>
      </div>
      {note && <p className="rounded-lg bg-foreground/6 px-3 py-2 text-xs text-pretty">{note}</p>}
      <dl className="flex flex-col">
        {steps.map((step) => (
          <TestStep
            key={step.key}
            label={step.label}
            value={price(step.price)}
            valueKey={`${currency}:${step.price}`}
          />
        ))}
        <div className="mt-1 flex items-baseline justify-between gap-3 border-t pt-2">
          <dt className="text-sm font-semibold">{t("pricingWorkspace.tester.sell")}</dt>
          <dd className="flex flex-col items-end">
            <span
              key={`${currency}:${example.sellPrice}`}
              className="text-lg font-semibold tabular-nums animate-in fade-in duration-300 motion-reduce:animate-none"
            >
              {price(example.sellPrice)}
            </span>
            <span className="flex items-center gap-0.5 text-xs text-foreground/70">
              {(direction === "up" || direction === "down") && (
                <>
                  <DirectionIcon aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="sr-only">{t(`pricingWorkspace.tester.${direction}`)}</span>
                </>
              )}
              {direction === "same"
                ? t("pricingWorkspace.tester.noChange")
                : example.currentSellPrice == null
                  ? t("pricingWorkspace.tester.newPrice")
                  : t("pricingWorkspace.tester.was", {
                      price: formatPriceInCurrency(example.currentSellPrice, currentCurrency),
                    })}
            </span>
          </dd>
        </div>
        {adjustedListings.length > 0 && (
          <div className="mt-2 border-t pt-1">
            {adjustedListings.map((listing) => (
              <TestStep
                key={listing.key}
                label={t("pricingWorkspace.tester.listedAt", { marketplace: listing.name })}
                value={money(listing.price)}
                valueKey={`${listing.price}`}
              />
            ))}
          </div>
        )}
        <div className="mt-2 border-t pt-1">
          <TestStep
            label={
              buyShare == null
                ? t("pricingWorkspace.tester.notBuying")
                : t("pricingWorkspace.tester.buy", { percent: buyShare })
            }
            value={example.buyPrice > 0 ? money(example.buyPrice) : <MissingPrice />}
            valueKey={`${currency}:${example.buyPrice}`}
          />
        </div>
      </dl>
    </div>
  );
}
