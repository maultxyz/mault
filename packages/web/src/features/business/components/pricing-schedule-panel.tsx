import { Switch } from "@/components/ui/switch";
import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { PriceWarningSettingsFields } from "@/features/business/components/price-warning-settings-fields";
import { PricingAutoRepriceSwitch } from "@/features/business/components/pricing-auto-reprice-switch";
import { PricingPanel, PricingPanelStage } from "@/features/business/components/pricing-panel";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { PricingDraftsProps } from "@/lib/interfaces/business";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PricingSchedulePanel({ drafts }: PricingDraftsProps) {
  const { t } = useTranslation("business");
  const isPriceWarningsEnabled = usePriceWarningsEnabled();
  const canHoldPrices = useFeatureFlag("priceChangeApprovals");
  const { businessDraft } = drafts;
  const [repricesNightly, warnsAboutChanges] = useWatch({
    control: businessDraft.control,
    name: ["sell.autoRepriceAfterPriceSync", "sell.priceWarnings.isEnabled"],
  });
  const disabled = businessDraft.isSaving || !businessDraft.canManage;
  return (
    <PricingPanel
      heading={t("pricingWorkspace.views.schedule")}
      description={t("pricingWorkspace.schedule.description")}
    >
      <PricingPanelStage heading={t("pricingWorkspace.schedule.nightly")}>
        <PricingAutoRepriceSwitch control={businessDraft.control} disabled={disabled} />
      </PricingPanelStage>
      {isPriceWarningsEnabled && (
        <PricingPanelStage heading={t("priceWarnings.settings.heading")}>
          <PriceWarningSettingsFields control={businessDraft.control} disabled={disabled} />
        </PricingPanelStage>
      )}
      {isPriceWarningsEnabled && canHoldPrices && (
        <PricingPanelStage heading={t("pricingWorkspace.schedule.approvals")}>
          <Controller
            control={businessDraft.control}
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
                        ? "pricingWorkspace.schedule.holdHint"
                        : "pricingWorkspace.schedule.holdNeeds",
                    )}
                  </p>
                </div>
              </div>
            )}
          />
        </PricingPanelStage>
      )}
    </PricingPanel>
  );
}
