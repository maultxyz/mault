import { ConditionMultipliersSetting } from "@/components/condition-multipliers-setting";
import { ManagersOnlyNote } from "@/components/managers-only-note";
import { PriceSourceToggle } from "@/components/price-source-toggle";
import { SettingsSection } from "@/components/settings-section";
import {
  ConditionMultipliersSkeleton,
  PriceSourceToggleSkeleton,
} from "@/components/market-pricing-skeletons";
import type { MarketPricingSectionsProps } from "@/lib/interfaces/settings";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function MarketPricingSections({ draft }: MarketPricingSectionsProps) {
  const { t } = useTranslation("settings");
  const disabled = draft.isLoading || draft.isSaving;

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
