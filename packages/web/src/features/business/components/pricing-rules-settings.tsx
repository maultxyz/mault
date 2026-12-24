import { Callout } from "@/components/callout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useOffersPhonePricing } from "@/features/business/api/use-offers-phone-pricing";
import { PricingAutoRepriceSwitch } from "@/features/business/components/pricing-auto-reprice-switch";
import { PricingRuleEditLink } from "@/features/business/components/pricing-rule-edit-link";
import { PricingRuleRowControls } from "@/features/business/components/pricing-rule-row-controls";
import { PricingRulesHowItWorks } from "@/features/business/components/pricing-rules-how-it-works";
import { PricingRuleSummaryText } from "@/features/business/components/pricing-rule-summary";
import { RepriceDialog } from "@/features/business/components/reprice-dialog";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  PRICING_RULE_NEW_ID,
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
  IconPlus,
  IconWand,
} from "@tabler/icons-react";
import { useState } from "react";
import { useFieldArray, useWatch } from "react-hook-form";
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
  const canEditOnThisScreen = useOffersPhonePricing({ onDesktop: true });
  const canEdit = !disabled && canEditOnThisScreen;
  const canOpenRules = !isMobile || !hasUnsavedChanges;
  const rulesChanged =
    !!settings &&
    hasRulesChangedSinceReprice(
      settings?.sell.rulesUpdatedAt ?? null,
      settings?.sell.lastRepricedAt ?? null,
    );
  const fallbackRule = useWatch({ control, name: "sell.fallbackRule" });

  return (
    <div className="flex flex-col gap-4 md:gap-3">
      <PricingRulesHowItWorks />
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
      {!canEditOnThisScreen && <Callout variant="info">{t("pricingRules.editOnDesktop")}</Callout>}
      <ol className="flex flex-col divide-y rounded-lg bg-foreground/6" data-tour="pricing-rules-list">
        {fields.map((field, index) => {
          const rule = rules[index] ?? field;
          return (
            <li key={field.fieldKey} className="flex items-start gap-3 px-3 py-2.5 max-md:flex-wrap max-md:justify-end">
              <span className="mt-0.5 w-5 shrink-0 text-xs text-foreground/70 tabular-nums">
                {index + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1 max-md:basis-[calc(100%-2rem)]">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className="truncate">{rule.name}</span>
                  {!rule.isEnabled && <Badge variant="outline">{t("pricingRules.off")}</Badge>}
                </span>
                <PricingRuleSummaryText rule={rule} />
              </div>
              {canEdit && (
                <PricingRuleRowControls
                  control={control}
                  index={index}
                  rule={rule}
                  ruleCount={fields.length}
                  canOpen={canOpenRules}
                  onMove={move}
                />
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
            <PricingRuleEditLink
              ruleId={FALLBACK_PRICING_RULE_ID}
              name={t("pricingRules.everythingElse")}
              disabled={!canOpenRules}
            />
          )}
        </li>
      </ol>
      {canEdit && (
        <div className="flex flex-col gap-1">
          <div>
            <Button
              variant="outline"
              data-tour="pricing-rules-add"
              disabled={!canOpenRules || fields.length >= PRICING_RULES_MAX}
              nativeButton={!canOpenRules}
              render={canOpenRules ? <Link to={pricingRulePath(PRICING_RULE_NEW_ID)} /> : undefined}
            >
              <IconPlus />
              {t("pricingRules.add")}
            </Button>
          </div>
          {!canOpenRules && (
            <p role="status" className="text-xs text-foreground/70">
              {t("pricingRules.openAfterSave")}
            </p>
          )}
          {canOpenRules && fields.length === 0 && (
            <p className="text-xs text-foreground/70">{t("pricingRules.addHint")}</p>
          )}
        </div>
      )}
      <PricingAutoRepriceSwitch control={control} disabled={disabled} />
      {access?.canManageSettings && (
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
