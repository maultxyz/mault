import { ConditionMultipliersSetting } from "@/components/condition-multipliers-setting";
import { ConditionScaleToggle } from "@/components/condition-scale-toggle";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { ManagersOnlyNote } from "@/components/managers-only-note";
import { PriceSourceToggle } from "@/components/price-source-toggle";
import { SettingsSection } from "@/components/settings-section";
import {
  ConditionMultipliersSkeleton,
  PriceSourceToggleSkeleton,
} from "@/components/market-pricing-skeletons";
import type { MarketPricingSectionsProps } from "@/lib/interfaces/settings";
import { Controller, useWatch } from "react-hook-form";
import { DEFAULT_CONDITION_SCALE } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function MarketPricingSections({ draft }: MarketPricingSectionsProps) {
  const { t } = useTranslation("settings");
  const disabled = draft.isLoading || draft.isSaving;
  const hasCardmarketConditions = useFeatureFlag("cardmarketConditions");
  const draftConditionScale = useWatch({ control: draft.control, name: "conditionScale" });
  const conditionScale = hasCardmarketConditions ? draftConditionScale : DEFAULT_CONDITION_SCALE;

  return (
    <>
      <SettingsSection
        heading={t("pricing.heading")}
        description={t("pricing.description")}
      >
        {!draft.isLoading && !draft.canManageOrgSettings && <ManagersOnlyNote />}
        {draft.isLoading ? (
          <PriceSourceToggleSkeleton />
        ) : (
          <Controller
            control={draft.control}
            name="priceSource"
            render={({ field }) => (
              <PriceSourceToggle
                value={field.value}
                disabled={!draft.canManageOrgSettings}
                onChange={field.onChange}
              />
            )}
          />
        )}
      </SettingsSection>
      {hasCardmarketConditions && (
        <SettingsSection heading={t("conditionScale.heading")} description={t("conditionScale.description")}>
          {draft.isLoading ? (
            <PriceSourceToggleSkeleton />
          ) : (
            <Controller
              control={draft.control}
              name="conditionScale"
              render={({ field }) => (
                <ConditionScaleToggle
                  value={field.value}
                  disabled={disabled || !draft.canManageOrgSettings}
                  onChange={field.onChange}
                />
              )}
            />
          )}
          <p className="text-xs text-pretty text-foreground/70">{t("conditionScale.switchNote")}</p>
        </SettingsSection>
      )}
      <SettingsSection
        heading={t("conditionPricing.heading")}
        description={t("conditionPricing.description")}
      >
        {draft.isLoading ? (
          <ConditionMultipliersSkeleton />
        ) : (
          <Controller
            control={draft.control}
            name="conditionMultipliers"
            render={({ field, fieldState }) => (
              <ConditionMultipliersSetting
                value={field.value}
                conditionScale={conditionScale}
                disabled={disabled || !draft.canManageOrgSettings}
                errors={[fieldState.error]}
                onChange={field.onChange}
              />
            )}
          />
        )}
      </SettingsSection>
    </>
  );
}
