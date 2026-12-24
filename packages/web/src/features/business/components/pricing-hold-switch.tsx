import { Switch } from "@/components/ui/switch";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { PricingHoldSwitchProps } from "@/lib/interfaces/business";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PricingHoldSwitch({ control, disabled }: PricingHoldSwitchProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const [repricesNightly, warnsAboutChanges] = useWatch({
    control,
    name: ["sell.autoRepriceAfterPriceSync", "sell.priceWarnings.isEnabled"],
  });
  return (
    <Controller
      control={control}
      name="sell.priceWarnings.holdsLargeChanges"
      render={({ field }) => (
        <div className="flex items-start gap-3">
          <Switch
            id="pricing-holds-large-changes"
            checked={field.value && repricesNightly && warnsAboutChanges}
            disabled={disabled || !repricesNightly || !warnsAboutChanges}
            onCheckedChange={field.onChange}
            aria-describedby="pricing-holds-large-changes-hint"
          />
          <div className="flex flex-col gap-0.5">
            <label htmlFor="pricing-holds-large-changes" className="text-control font-medium">
              {t("pricingWorkspace.schedule.hold")}
            </label>
            <p id="pricing-holds-large-changes-hint" className="text-xs text-pretty text-foreground/70">
              {t(
                repricesNightly && warnsAboutChanges
                  ? isMobile
                    ? "pricingWorkspace.schedule.phoneHoldHint"
                    : "pricingWorkspace.schedule.holdHint"
                  : "pricingWorkspace.schedule.holdNeeds",
              )}
            </p>
          </div>
        </div>
      )}
    />
  );
}
