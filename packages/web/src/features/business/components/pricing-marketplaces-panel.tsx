import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import {
  useMarketplacePriceUpdatesEnabled,
  useReleasedMarketplaces,
} from "@/features/business/api/use-marketplace-listings-enabled";
import { NumberInput } from "@/features/business/components/number-input";
import { PricingPanel, PricingPanelStage } from "@/features/business/components/pricing-panel";
import type { PricingDraftsProps } from "@/lib/interfaces/business";
import { MARKETPLACE_ADJUST_PERCENT_MAX, MARKETPLACE_ADJUST_PERCENT_MIN } from "@magic-vault/shared";
import { useId } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PricingMarketplacesPanel({ drafts }: PricingDraftsProps) {
  const { t } = useTranslation("business");
  const id = useId();
  const marketplaces = useReleasedMarketplaces();
  const canSendPrices = useMarketplacePriceUpdatesEnabled();
  const { control, isSaving, canManage } = drafts.businessDraft;
  const disabled = isSaving || !canManage;
  return (
    <PricingPanel
      heading={t("pricingWorkspace.views.marketplaces")}
      description={t("pricingWorkspace.marketplaces.description")}
    >
      {marketplaces.map(({ key, name, integration }) => (
        <PricingPanelStage key={key} heading={name}>
          <Controller
            control={control}
            name={`sell.marketplaces.${key}.adjustPercent`}
            render={({ field, fieldState }) => (
              <Field className="w-56 max-w-full" data-invalid={fieldState.invalid || undefined}>
                <FieldLabel htmlFor={`${id}-${key}-adjust`}>
                  {t("pricingWorkspace.marketplaces.adjust")}
                </FieldLabel>
                <NumberInput
                  id={`${id}-${key}-adjust`}
                  min={MARKETPLACE_ADJUST_PERCENT_MIN}
                  max={MARKETPLACE_ADJUST_PERCENT_MAX}
                  step={1}
                  disabled={disabled}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value}
                  onChange={field.onChange}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={`${id}-${key}-adjust-hint`}
                />
                <FieldDescription id={`${id}-${key}-adjust-hint`}>
                  {t("pricingWorkspace.marketplaces.adjustHint")}
                </FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          {integration.priceUpdates !== "automatic" ? (
            <p className="text-xs text-pretty text-foreground/70">
              {t("priceUpdates.pricingToolHint", { marketplace: name })}
            </p>
          ) : canSendPrices ? (
            <Controller
              control={control}
              name={`sell.marketplaces.${key}.sendsAfterReprice`}
              render={({ field }) => (
                <div className="flex items-start gap-3">
                  <Switch
                    id={`${id}-${key}-send`}
                    checked={field.value}
                    disabled={disabled}
                    onCheckedChange={field.onChange}
                    aria-describedby={`${id}-${key}-send-hint`}
                  />
                  <div className="flex flex-col gap-0.5">
                    <label htmlFor={`${id}-${key}-send`} className="text-control font-medium">
                      {t("pricingWorkspace.marketplaces.send")}
                    </label>
                    <p id={`${id}-${key}-send-hint`} className="text-xs text-pretty text-foreground/70">
                      {t("pricingWorkspace.marketplaces.sendHint", { marketplace: name })}
                    </p>
                  </div>
                </div>
              )}
            />
          ) : null}
        </PricingPanelStage>
      ))}
    </PricingPanel>
  );
}
