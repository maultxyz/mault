import { ConditionMultipliersSetting } from "@/components/condition-multipliers-setting";
import { ConditionScaleToggle } from "@/components/condition-scale-toggle";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { ManagersOnlyNote } from "@/components/managers-only-note";
import { PriceSourceToggle } from "@/components/price-source-toggle";
import { PricingPanel, PricingPanelStage } from "@/features/business/components/pricing-panel";
import type { PricingDraftsProps } from "@/lib/interfaces/business";
import { Controller, useWatch } from "react-hook-form";
import { DEFAULT_CONDITION_SCALE } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PricingBasePanel({ drafts }: PricingDraftsProps) {
  const { t } = useTranslation("business");
  const { t: tSettings } = useTranslation("settings");
  const { orgDraft } = drafts;
  const disabled = orgDraft.isSaving || !orgDraft.canManageOrgSettings;
  const hasCardmarketConditions = useFeatureFlag("cardmarketConditions");
  const draftConditionScale = useWatch({ control: orgDraft.control, name: "conditionScale" });
  const conditionScale = hasCardmarketConditions ? draftConditionScale : DEFAULT_CONDITION_SCALE;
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
      {hasCardmarketConditions && (
        <PricingPanelStage heading={tSettings("conditionScale.heading")}>
          <Controller
            control={orgDraft.control}
            name="conditionScale"
            render={({ field }) => (
              <ConditionScaleToggle value={field.value} disabled={disabled} onChange={field.onChange} />
            )}
          />
          <p className="text-xs text-pretty text-foreground/70">{tSettings("conditionScale.switchNote")}</p>
        </PricingPanelStage>
      )}
      <PricingPanelStage heading={tSettings("conditionPricing.heading")}>
        <Controller
          control={orgDraft.control}
          name="conditionMultipliers"
          render={({ field, fieldState }) => (
            <ConditionMultipliersSetting
              layout="row"
              value={field.value}
              conditionScale={conditionScale}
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
