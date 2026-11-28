import { describe, expect, it } from "vitest";
import { pricingRuleExamplePrice, pricingRuleSchema } from "@magic-vault/shared";
import { PRICING_RULE_FORM_DEFAULT_VALUES, PRICING_RULE_TEMPLATES } from "@/lib/constants/business";
import { pricingRuleFormSchema } from "@/schemas/pricing-rule-form.schema";
import {
  formValuesToPricingRule,
  pricingRuleTemplateValues,
  pricingRuleToFormValues,
} from "./pricing-rules";

const RULE_ID = "11111111-1111-4111-8111-111111111111";

describe("pricing rule form", () => {
  it("turns every template into a valid stored rule", () => {
    for (const template of PRICING_RULE_TEMPLATES) {
      const values = pricingRuleTemplateValues(template, template.key);
      expect(pricingRuleFormSchema.safeParse(values).success).toBe(true);
      expect(pricingRuleSchema.safeParse(formValuesToPricingRule(RULE_ID, values)).success).toBe(true);
    }
  });

  it("stores lowering by a percentage as a negative adjustment and reads it back", () => {
    const values = {
      ...PRICING_RULE_FORM_DEFAULT_VALUES,
      name: "Undercut",
      adjustDirection: "lower" as const,
      adjustValue: 5,
      fallbackInputs: ["tcgMarket" as const],
      startFrom: "tcgLow" as const,
    };
    const rule = formValuesToPricingRule(RULE_ID, values);
    expect(rule.price.adjustPercent).toBe(-5);
    expect(rule.price.adjustAmount).toBe(0);
    expect(rule.price.inputs).toEqual(["tcgLow", "tcgMarket"]);
    expect(pricingRuleToFormValues(rule)).toEqual(values);
    expect(pricingRuleExamplePrice(rule, 10, "USD")).toBe(9.5);
  });

  it("drops card filters when the rule covers all cards", () => {
    const rule = formValuesToPricingRule(RULE_ID, {
      ...PRICING_RULE_FORM_DEFAULT_VALUES,
      name: "All",
      coversAllCards: true,
      finish: "foil",
      maxBasePrice: 2,
    });
    expect(rule.match.finish).toBe("any");
    expect(rule.match.maxBasePrice).toBeNull();
    expect(pricingRuleToFormValues(rule).coversAllCards).toBe(true);
  });

  it("asks for an amount when the price is raised or lowered", () => {
    const result = pricingRuleFormSchema.safeParse({
      ...PRICING_RULE_FORM_DEFAULT_VALUES,
      name: "Raise",
      adjustDirection: "raise",
      adjustValue: null,
    });
    expect(result.success).toBe(false);
  });
});
