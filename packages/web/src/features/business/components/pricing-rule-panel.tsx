import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { PricingPanel } from "@/features/business/components/pricing-panel";
import { PricingRuleCardsStep } from "@/features/business/components/pricing-rule-cards-step";
import { PricingRuleLimitsStep } from "@/features/business/components/pricing-rule-limits-step";
import { PricingRulePriceStep } from "@/features/business/components/pricing-rule-price-step";
import { PricingRuleStepLayoutContext } from "@/features/business/lib/pricing-rule-step-layout";
import type { PricingRulePanelProps } from "@/lib/interfaces/business";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  FALLBACK_PRICING_RULE_ID,
  pricingRuleFormSchema,
  pricingRuleToFormValues,
  type PricingRuleFormValues,
} from "@magic-vault/shared";
import { IconArrowDown, IconArrowUp, IconTrash } from "@tabler/icons-react";
import { useEffect, useEffectEvent, useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PricingRulePanel({
  rule,
  ruleDrafts,
  currency,
  showsAllErrors,
  onRemoved,
}: PricingRulePanelProps) {
  const { t } = useTranslation("business");
  const id = useId();
  const isFallback = rule.id === FALLBACK_PRICING_RULE_ID;
  const position = ruleDrafts.rules.findIndex((entry) => entry.id === rule.id);
  const form = useForm<PricingRuleFormValues>({
    resolver: zodResolver(pricingRuleFormSchema),
    mode: "onChange",
    defaultValues: ruleDrafts.unfinishedValuesByRuleId.get(rule.id) ?? pricingRuleToFormValues(rule),
  });
  const { control, subscribe, trigger } = form;
  const saveToDraft = useEffectEvent((values: PricingRuleFormValues) =>
    ruleDrafts.changeRule(rule.id, values),
  );

  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ values }) => saveToDraft(values),
      }),
    [subscribe],
  );
  useEffect(() => {
    if (showsAllErrors) void trigger(undefined, { shouldFocus: true });
  }, [showsAllErrors, trigger]);

  return (
    <PricingPanel
      heading={isFallback ? t("pricingRules.everythingElse") : rule.name}
      badge={
        isFallback ? (
          <Badge variant="secondary">{t("pricingRules.alwaysLast")}</Badge>
        ) : (
          !rule.isEnabled && <Badge variant="outline">{t("pricingRules.off")}</Badge>
        )
      }
      description={
        isFallback
          ? t("pricingWorkspace.rule.fallbackDescription")
          : t("pricingWorkspace.rule.position", {
              position: position + 1,
              total: ruleDrafts.rules.length + 1,
            })
      }
      action={
        !isFallback && (
          <div className="flex items-center gap-1.5" data-tour="pricing-rule-row-controls">
            <Controller
              control={control}
              name="isEnabled"
              render={({ field }) => (
                <div className="mr-1.5 flex items-center gap-2">
                  <label htmlFor={`${id}-enabled`} className="text-control">
                    {t("pricingRules.editor.enabled")}
                  </label>
                  <Switch
                    id={`${id}-enabled`}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("pricingRules.moveUp", { name: rule.name })}
              disabled={position <= 0}
              onClick={() => ruleDrafts.moveRule(rule.id, -1)}
            >
              <IconArrowUp />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("pricingRules.moveDown", { name: rule.name })}
              disabled={position >= ruleDrafts.rules.length - 1}
              onClick={() => ruleDrafts.moveRule(rule.id, 1)}
            >
              <IconArrowDown />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("pricingWorkspace.rule.remove", { name: rule.name })}
              onClick={() => {
                ruleDrafts.removeRule(rule.id);
                onRemoved();
              }}
            >
              <IconTrash />
            </Button>
          </div>
        )
      }
    >
      {!isFallback && (
        <Controller
          control={control}
          name="name"
          render={({ field, fieldState }) => (
            <Field className="max-w-md" data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor={`${id}-name`}>{t("pricingRules.editor.name")}</FieldLabel>
              <Input id={`${id}-name`} {...field} aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      )}
      <PricingRuleStepLayoutContext value="stages">
        {!isFallback && <PricingRuleCardsStep control={control} currency={currency} stepNumber={1} />}
        <PricingRulePriceStep control={control} currency={currency} stepNumber={isFallback ? 1 : 2} />
        <PricingRuleLimitsStep control={control} currency={currency} stepNumber={isFallback ? 2 : 3} />
      </PricingRuleStepLayoutContext>
    </PricingPanel>
  );
}
