import { Callout } from "@/components/callout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { PricingRuleSummaryText } from "@/features/business/components/pricing-rule-summary";
import { RepriceDialog } from "@/features/business/components/reprice-dialog";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  PRICING_RULE_NEW_ID,
  PRICING_RULES_HOW_IT_WORKS_STEPS,
  pricingRulePath,
  REPRICE_ALL_INVENTORY_SCOPE,
} from "@/lib/constants/business";
import type { PricingRulesSettingsProps } from "@/lib/interfaces/business";
import {
  FALLBACK_PRICING_RULE_ID,
  hasRulesChangedSinceReprice,
  PRICING_RULES_MAX,
} from "@magic-vault/shared";
import {
  IconArrowDown,
  IconArrowUp,
  IconPencil,
  IconPlus,
  IconWand,
} from "@tabler/icons-react";
import { useState } from "react";
import { Controller, useFieldArray, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PricingRulesSettings({
  control,
  disabled,
  hasUnsavedChanges,
}: PricingRulesSettingsProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { settings, access } = useBusinessAccess();
  const { fields, move } = useFieldArray({ control, name: "sell.rules", keyName: "fieldKey" });
  const rules = useWatch({ control, name: "sell.rules" });
  const [isRepriceOpen, setIsRepriceOpen] = useState(false);
  const canEdit = !disabled && !isMobile;
  const savedRuleCount = settings?.sell.rules.length ?? 0;
  const rulesChanged =
    savedRuleCount > 0 &&
    hasRulesChangedSinceReprice(
      settings?.sell.rulesUpdatedAt ?? null,
      settings?.sell.lastRepricedAt ?? null,
    );
  const fallbackRule = useWatch({ control, name: "sell.fallbackRule" });

  return (
    <div className="flex flex-col gap-4 md:gap-3">
      <ol className="grid gap-2 text-sm md:grid-cols-3" aria-label={t("pricingRules.howItWorks.title")}>
        {PRICING_RULES_HOW_IT_WORKS_STEPS.map((step, index) => (
          <li key={step} className="flex gap-2 rounded-lg bg-foreground/6 p-3">
            <span
              aria-hidden="true"
              className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
            >
              {index + 1}
            </span>
            <span>{t(`pricingRules.howItWorks.${step}`)}</span>
          </li>
        ))}
      </ol>
      {rulesChanged && !hasUnsavedChanges && (
        <Callout
          variant="warning"
          action={
            access?.canManageSettings ? (
              <Button variant="outline" onClick={() => setIsRepriceOpen(true)}>
                <IconWand />
                {t("pricingRules.reprice")}
              </Button>
            ) : undefined
          }
        >
          {t("pricingRules.changedSinceReprice")}
        </Callout>
      )}
      {isMobile && <Callout variant="info">{t("pricingRules.editOnDesktop")}</Callout>}
      <ol className="flex flex-col divide-y rounded-lg bg-foreground/6" data-tour="pricing-rules-list">
        {fields.map((field, index) => {
          const rule = rules[index] ?? field;
          return (
            <li key={field.fieldKey} className="flex items-start gap-3 px-3 py-2.5">
              <span className="mt-0.5 w-5 shrink-0 text-xs text-foreground/70 tabular-nums">
                {index + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className="truncate">{rule.name}</span>
                  {!rule.isEnabled && <Badge variant="outline">{t("pricingRules.off")}</Badge>}
                </span>
                <PricingRuleSummaryText rule={rule} />
              </div>
              {canEdit && (
                <div
                  className="flex shrink-0 items-center gap-1.5"
                  data-tour={index === 0 ? "pricing-rule-row-controls" : undefined}
                >
                  <Controller
                    control={control}
                    name={`sell.rules.${index}.isEnabled`}
                    render={({ field: enabledField }) => (
                      <Switch
                        aria-label={t("pricingRules.enable", { name: rule.name })}
                        checked={enabledField.value}
                        onCheckedChange={enabledField.onChange}
                      />
                    )}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("pricingRules.moveUp", { name: rule.name })}
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    <IconArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("pricingRules.moveDown", { name: rule.name })}
                    disabled={index === fields.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <IconArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("pricingRules.edit", { name: rule.name })}
                    nativeButton={false}
                    render={<Link to={pricingRulePath(rule.id)} />}
                  >
                    <IconPencil />
                  </Button>
                </div>
              )}
            </li>
          );
        })}
        <li className="flex items-start gap-3 px-3 py-2.5" data-tour="pricing-rules-everything-else">
          <span className="mt-0.5 w-5 shrink-0 text-xs text-foreground/70 tabular-nums">
            {fields.length + 1}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              {t("pricingRules.everythingElse")}
              <Badge variant="secondary">{t("pricingRules.alwaysLast")}</Badge>
            </span>
            <PricingRuleSummaryText rule={fallbackRule} />
          </div>
          {canEdit && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("pricingRules.edit", { name: t("pricingRules.everythingElse") })}
              nativeButton={false}
              render={<Link to={pricingRulePath(FALLBACK_PRICING_RULE_ID)} />}
            >
              <IconPencil />
            </Button>
          )}
        </li>
      </ol>
      {canEdit && (
        <div className="flex flex-col gap-1">
          <div>
            <Button
              variant="outline"
              data-tour="pricing-rules-add"
              disabled={fields.length >= PRICING_RULES_MAX}
              nativeButton={false}
              render={<Link to={pricingRulePath(PRICING_RULE_NEW_ID)} />}
            >
              <IconPlus />
              {t("pricingRules.add")}
            </Button>
          </div>
          {fields.length === 0 && (
            <p className="text-xs text-foreground/70">{t("pricingRules.addHint")}</p>
          )}
        </div>
      )}
      <Controller
        control={control}
        name="sell.autoRepriceAfterPriceSync"
        render={({ field }) => (
          <div className="flex items-start gap-3" data-tour="pricing-rules-auto-reprice">
            <Switch
              id="pricing-rules-auto-reprice"
              checked={field.value}
              disabled={disabled}
              onCheckedChange={field.onChange}
              aria-describedby="pricing-rules-auto-reprice-hint"
            />
            <div className="flex flex-col gap-0.5">
              <label htmlFor="pricing-rules-auto-reprice" className="text-control font-medium">
                {t("pricingRules.autoReprice")}
              </label>
              <p id="pricing-rules-auto-reprice-hint" className="text-xs text-foreground/70">
                {t("pricingRules.autoRepriceHint")}
              </p>
            </div>
          </div>
        )}
      />
      {access?.canManageSettings && savedRuleCount > 0 && (
        <div className="flex flex-col gap-1">
          <div>
            <Button
              data-tour="pricing-rules-reprice"
              disabled={hasUnsavedChanges}
              onClick={() => setIsRepriceOpen(true)}
            >
              <IconWand />
              {t("pricingRules.reprice")}
            </Button>
          </div>
          <p className="text-xs text-foreground/70">
            {hasUnsavedChanges ? t("pricingRules.saveFirst") : t("pricingRules.repriceHint")}
          </p>
        </div>
      )}
      <RepriceDialog
        open={isRepriceOpen}
        onOpenChange={setIsRepriceOpen}
        scope={REPRICE_ALL_INVENTORY_SCOPE}
      />
    </div>
  );
}
