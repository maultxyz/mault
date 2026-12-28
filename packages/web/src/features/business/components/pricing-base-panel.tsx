import { ConditionMultipliersSetting } from "@/components/condition-multipliers-setting";
import { ManagersOnlyNote } from "@/components/managers-only-note";
import { PriceSourceToggle } from "@/components/price-source-toggle";
import { PricingPanel, PricingPanelStage } from "@/features/business/components/pricing-panel";
import type { PricingDraftsProps } from "@/lib/interfaces/business";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PricingBasePanel({ drafts }: PricingDraftsProps) {
  const { t } = useTranslation("business");
  const { t: tSettings } = useTranslation("settings");
  const { orgDraft } = drafts;
  const disabled = orgDraft.isSaving || !orgDraft.canManageOrgSettings;
  return (
    <PricingPanel
      heading={t("pricingWorkspace.views.base")}
      description={t("pricingWorkspace.base.description")}
    >
      {!orgDraft.canManageOrgSettings && <ManagersOnlyNote />}
      <PricingPanelStage heading={t("pricingWorkspace.base.source")}>
        <Controller
          control={orgDraft.control}
          name="priceSource"
          render={({ field }) => (
            <PriceSourceToggle value={field.value} disabled={disabled} onChange={field.onChange} />
          )}
        />
        <p className="text-xs text-pretty text-foreground/70">{tSettings("pricing.description")}</p>
      </PricingPanelStage>
      <PricingPanelStage heading={tSettings("conditionPricing.heading")}>
        <Controller
          control={orgDraft.control}
          name="conditionMultipliers"
          render={({ field, fieldState }) => (
            <ConditionMultipliersSetting
              layout="row"
              value={field.value}
              disabled={disabled}
              errors={[fieldState.error]}
              onChange={field.onChange}
            />
          )}
        />
        <p className="text-xs text-pretty text-foreground/70">
          {tSettings("conditionPricing.description")}
        </p>
      </PricingPanelStage>
    </PricingPanel>
  );
}
