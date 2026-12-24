import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PricingRuleEditLink } from "@/features/business/components/pricing-rule-edit-link";
import type { PricingRuleRowControlsProps } from "@/lib/interfaces/business";
import { IconArrowDown, IconArrowUp } from "@tabler/icons-react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PricingRuleRowControls({
  control,
  index,
  rule,
  ruleCount,
  canOpen,
  onMove,
}: PricingRuleRowControlsProps) {
  const { t } = useTranslation("business");
  return (
    <div
      className="flex shrink-0 items-center gap-1.5"
      data-tour={index === 0 ? "pricing-rule-row-controls" : undefined}
    >
      <Controller
        control={control}
        name={`sell.rules.${index}.isEnabled`}
        render={({ field }) => (
          <Switch
            aria-label={t("pricingRules.enable", { name: rule.name })}
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("pricingRules.moveUp", { name: rule.name })}
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
      >
        <IconArrowUp />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("pricingRules.moveDown", { name: rule.name })}
        disabled={index === ruleCount - 1}
        onClick={() => onMove(index, index + 1)}
      >
        <IconArrowDown />
      </Button>
      <PricingRuleEditLink ruleId={rule.id} name={rule.name} disabled={!canOpen} />
    </div>
  );
}
