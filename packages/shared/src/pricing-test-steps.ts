import { DEFAULT_CARD_CONDITION } from "./constants/card-condition.constant";
import type { PricingPipelineExample } from "./interfaces/pricing-pipeline.interface";
import type { PricingTestStep, PricingTestStepContext } from "./interfaces/pricing-test-steps.interface";
import type { PricingRule } from "./interfaces/pricing-rules.interface";

const differsInCents = (first: number, second: number) => Math.round(first * 100) !== Math.round(second * 100);

export function describePricingTestSteps(
  example: PricingPipelineExample,
  rule: PricingRule | null,
  { translate, formatPrice }: PricingTestStepContext,
): PricingTestStep[] {
  const { steps } = example;
  const described: PricingTestStep[] = [
    { key: "nearMint", label: translate("pricingWorkspace.tester.nearMint"), price: example.nearMintPrice },
  ];
  if (example.condition !== DEFAULT_CARD_CONDITION) {
    const condition = translate(`pricingRules.conditions.${example.condition}`);
    described.push({
      key: "condition",
      label: example.usesConditionMarketPrice
        ? translate("pricingWorkspace.tester.conditionMarket", { condition })
        : translate("pricingWorkspace.tester.condition", { condition, percent: example.conditionPercent }),
      price: example.marketPrice,
    });
  }
  if (!steps) return described;
  if (steps.input !== "orgMarket" && differsInCents(steps.startPrice, example.marketPrice ?? 0)) {
    described.push({ key: "input", label: translate(`pricingRules.inputs.${steps.input}`), price: steps.startPrice });
  }
  const adjustment = rule ? rule.price.adjustPercent || rule.price.adjustAmount : 0;
  if (rule && adjustment !== 0) {
    described.push({
      key: "adjusted",
      label: translate(adjustment > 0 ? "pricingWorkspace.tester.raised" : "pricingWorkspace.tester.lowered", {
        amount: rule.price.adjustPercent !== 0 ? `${Math.abs(adjustment)}%` : formatPrice(Math.abs(adjustment)),
      }),
      price: steps.adjustedPrice,
    });
  }
  if (steps.limit) {
    described.push({
      key: "limit",
      label: translate(`pricingWorkspace.tester.limits.${steps.limit}`),
      price: steps.limitedPrice,
    });
  }
  if (rule && differsInCents(steps.limitedPrice, steps.finalPrice)) {
    described.push({
      key: "rounded",
      label:
        rule.price.rounding === "none"
          ? translate("pricingWorkspace.tester.limits.maxPrice")
          : translate(`pricingRules.rounding.${rule.price.rounding}`),
      price: steps.finalPrice,
    });
  }
  return described;
}
