import { ConditionMultipliersSetting } from "@/components/condition-multipliers-setting";
import { ManagersOnlyNote } from "@/components/managers-only-note";
import { PriceSourceToggle } from "@/components/price-source-toggle";
import { SettingsSection } from "@/components/settings-section";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import type { MarketPricingSectionsProps } from "@/lib/interfaces/settings";
import { CARD_CONDITIONS, PRICE_SOURCES } from "@magic-vault/shared";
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
          <SkeletonStatus className="flex gap-2">
            {PRICE_SOURCES.map((source) => (
              <Skeleton key={source} className="h-14 w-36 rounded-lg" />
            ))}
          </SkeletonStatus>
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
          <div aria-hidden="true" className="flex flex-col gap-2">
            <div className="divide-y rounded-lg border">
              {CARD_CONDITIONS.map((condition) => (
                <div key={condition} className="flex items-center justify-between gap-3 px-3 py-2">
                  <Skeleton className="h-3.5 w-28" />
                  <span className="flex items-center gap-2">
                    <Skeleton className="h-11 w-20 rounded-lg md:h-7" />
                    <Skeleton className="h-3 w-3" />
                  </span>
                </div>
              ))}
            </div>
            <Skeleton className="h-2.5 w-2/3" />
          </div>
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
