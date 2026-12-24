import { movedRule } from "@/features/business/lib/pricing-workspace";
import { formValuesToPricingRule } from "@/features/business/lib/pricing-rules";
import type { BusinessSettingsDraft, SellRuleDrafts } from "@/lib/interfaces/business";
import { pricingRuleFormSchema, type PricingRuleFormValues } from "@/schemas/pricing-rule-form.schema";
import { FALLBACK_PRICING_RULE_ID, type PricingRule } from "@magic-vault/shared";
import { useState } from "react";
import { useWatch } from "react-hook-form";

function withoutRule(
  values: ReadonlyMap<string, PricingRuleFormValues>,
  ruleId: string,
): ReadonlyMap<string, PricingRuleFormValues> {
  if (!values.has(ruleId)) return values;
  const next = new Map(values);
  next.delete(ruleId);
  return next;
}

export function useSellRuleDrafts(businessDraft: BusinessSettingsDraft): SellRuleDrafts {
  const { form, control } = businessDraft;
  const rules = useWatch({ control, name: "sell.rules" });
  const fallbackRule = useWatch({ control, name: "sell.fallbackRule" });
  const [unfinishedValuesByRuleId, setUnfinishedValuesByRuleId] = useState<
    ReadonlyMap<string, PricingRuleFormValues>
  >(new Map());
  const [editVersion, setEditVersion] = useState(0);
  const setRules = (next: PricingRule[]) => form.setValue("sell.rules", next, { shouldDirty: true });

  return {
    rules,
    fallbackRule,
    unfinishedValuesByRuleId,
    editVersion,
    changeRule: (ruleId, values) => {
      if (!pricingRuleFormSchema.safeParse(values).success) {
        setUnfinishedValuesByRuleId((current) => new Map(current).set(ruleId, values));
        return;
      }
      setUnfinishedValuesByRuleId((current) => withoutRule(current, ruleId));
      if (ruleId === FALLBACK_PRICING_RULE_ID) {
        form.setValue(
          "sell.fallbackRule",
          formValuesToPricingRule(ruleId, { ...values, coversAllCards: true, isEnabled: true }),
          { shouldDirty: true },
        );
        return;
      }
      setRules(
        form
          .getValues("sell.rules")
          .map((rule) => (rule.id === ruleId ? formValuesToPricingRule(ruleId, values) : rule)),
      );
    },
    addRule: (values) => {
      const ruleId = crypto.randomUUID();
      setRules([...form.getValues("sell.rules"), formValuesToPricingRule(ruleId, values)]);
      return ruleId;
    },
    moveRule: (ruleId, offset) => setRules(movedRule(form.getValues("sell.rules"), ruleId, offset)),
    removeRule: (ruleId) => {
      setUnfinishedValuesByRuleId((current) => withoutRule(current, ruleId));
      setRules(form.getValues("sell.rules").filter((rule) => rule.id !== ruleId));
    },
    resetEdits: () => {
      setUnfinishedValuesByRuleId(new Map());
      setEditVersion((version) => version + 1);
    },
  };
}
