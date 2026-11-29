import { MissingPrice } from "@/components/missing-price";
import { usePricingRuleDescription } from "@/features/business/api/use-pricing-rule-description";
import { usePriceSource } from "@/hooks/use-price-source";
import { PRICING_RULE_EXAMPLE_MARKET_PRICES } from "@/lib/constants/business";
import type { PricingRuleSummaryProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { PRICE_SOURCE_FIELDS, pricingRuleExamplePrice } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PricingRuleSummaryText({ rule, className }: PricingRuleSummaryProps) {
  const { t } = useTranslation("business");
  const describe = usePricingRuleDescription();
  const description = describe(rule);
  return (
    <dl className={cn("grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs", className)}>
      <dt className="text-foreground/70">{t("pricingRules.summary.cardsLabel")}</dt>
      <dd>{description.cards.join(" · ")}</dd>
      <dt className="text-foreground/70">{t("pricingRules.summary.priceLabel")}</dt>
      <dd>{[...description.price, ...description.limits].join(" · ")}</dd>
    </dl>
  );
}

export function PricingRuleSummaryCard({ rule, className }: PricingRuleSummaryProps) {
  const { t } = useTranslation("business");
  const { format, source } = usePriceSource();
  const describe = usePricingRuleDescription();
  const description = describe(rule);
  const currency = PRICE_SOURCE_FIELDS[source].currency;
  const sections = [
    { key: "cards", title: t("pricingRules.summary.cardsLabel"), lines: description.cards },
    { key: "price", title: t("pricingRules.summary.priceLabel"), lines: description.price },
    {
      key: "limits",
      title: t("pricingRules.summary.limitsLabel"),
      lines: description.limits.length > 0 ? description.limits : [t("pricingRules.summary.noLimits")],
    },
  ];

  return (
    <aside
      aria-label={t("pricingRules.summary.heading")}
      data-tour="pricing-rule-summary"
      className={cn("flex flex-col gap-4 rounded-card bg-card p-4", className)}
    >
      <h2 className="text-base font-semibold">{t("pricingRules.summary.heading")}</h2>
      {sections.map((section) => (
        <div key={section.key} className="flex flex-col gap-1">
          <h3 className="text-xs font-medium text-foreground/70">{section.title}</h3>
          <ul className="flex flex-col gap-0.5 text-sm">
            {section.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ))}
      <div className="flex flex-col gap-1.5">
        <h3 className="text-xs font-medium text-foreground/70">{t("pricingRules.summary.examples")}</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-foreground/70">
              <th scope="col" className="pb-1 font-medium">
                {t("pricingRules.summary.exampleMarket")}
              </th>
              <th scope="col" className="pb-1 text-right font-medium">
                {t("pricingRules.summary.exampleSells")}
              </th>
            </tr>
          </thead>
          <tbody>
            {PRICING_RULE_EXAMPLE_MARKET_PRICES.map((marketPrice) => {
              const price = pricingRuleExamplePrice(rule, marketPrice, currency);
              return (
                <tr key={marketPrice} className="border-t">
                  <td className="py-1 tabular-nums">{format(marketPrice)}</td>
                  <td className="py-1 text-right font-semibold tabular-nums">
                    {price == null ? <MissingPrice /> : format(price)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-xs text-foreground/70">{t("pricingRules.summary.examplesHint")}</p>
      </div>
    </aside>
  );
}
