import { Switch } from "@/components/ui/switch";
import type { PricingAutoRepriceSwitchProps } from "@/lib/interfaces/business";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PricingAutoRepriceSwitch({ control, disabled }: PricingAutoRepriceSwitchProps) {
  const { t } = useTranslation("business");
  return (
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
  );
}
