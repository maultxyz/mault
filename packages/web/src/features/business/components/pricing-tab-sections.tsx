import { Callout } from "@/components/callout";
import { MarketPricingSections } from "@/components/market-pricing-sections";
import { SettingsSection, SettingsSections } from "@/components/settings-section";
import { SkeletonStatus } from "@/components/skeleton-status";
import { usePhonePricing } from "@/features/business/api/use-phone-pricing";
import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { BuylistSettings } from "@/features/business/components/buylist-settings";
import { PriceWarningSettingsFields } from "@/features/business/components/price-warning-settings-fields";
import { PricingAutoRepriceSwitch } from "@/features/business/components/pricing-auto-reprice-switch";
import { PricingHoldSwitch } from "@/features/business/components/pricing-hold-switch";
import { PricingMarketplacesPanel } from "@/features/business/components/pricing-marketplaces-panel";
import { PricingRulesSettings } from "@/features/business/components/pricing-rules-settings";
import {
  BuylistSettingsSkeleton,
  PricingRulesSettingsSkeleton,
} from "@/features/business/components/pricing-settings-skeletons";
import type { PricingTabSectionsProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function PricingTabSections({ tab, drafts }: PricingTabSectionsProps) {
  const { orgDraft, businessDraft } = drafts;
  const { t } = useTranslation("business");
  const phonePricing = usePhonePricing();
  const isPriceWarningsEnabled = usePriceWarningsEnabled();
  const businessDisabled =
    businessDraft.isLoading || businessDraft.isSaving || !businessDraft.canManage;
  const showsManagersOnly =
    (tab === "selling" || tab === "buying") && !businessDraft.isLoading && !businessDraft.canManage;

  return (
    <SettingsSections>
      {tab === "market" && <MarketPricingSections draft={orgDraft} />}
      {showsManagersOnly && <Callout variant="info">{t("settings.managersOnly")}</Callout>}
      {tab === "selling" && (
        <SettingsSection
          heading={t("pricingRules.heading")}
          description={t("pricingRules.description")}
        >
          {businessDraft.isLoading ? (
            <SkeletonStatus>
              <PricingRulesSettingsSkeleton />
            </SkeletonStatus>
          ) : (
            <PricingRulesSettings
              control={businessDraft.control}
              disabled={businessDisabled}
              hasUnsavedChanges={businessDraft.isDirty}
            />
          )}
        </SettingsSection>
      )}
      {tab === "selling" && !businessDraft.isLoading && (
        <SettingsSection heading={t("pricingWorkspace.schedule.nightly")}>
          <PricingAutoRepriceSwitch control={businessDraft.control} disabled={businessDisabled} />
        </SettingsSection>
      )}
      {tab === "selling" && isPriceWarningsEnabled && !businessDraft.isLoading && (
        <SettingsSection
          heading={t("priceWarnings.settings.heading")}
          description={t("priceWarnings.settings.description")}
        >
          <PriceWarningSettingsFields control={businessDraft.control} disabled={businessDisabled} />
          {phonePricing.canHoldPrices && (
            <PricingHoldSwitch control={businessDraft.control} disabled={businessDisabled} />
          )}
        </SettingsSection>
      )}
      {tab === "selling" && phonePricing.canPriceMarketplaces && !businessDraft.isLoading && (
        <PricingMarketplacesPanel drafts={drafts} />
      )}
      {tab === "buying" && (
        <SettingsSection
          heading={t("settings.buylist.heading")}
          description={t("settings.buylist.description")}
        >
          {businessDraft.isLoading ? (
            <BuylistSettingsSkeleton />
          ) : (
            <BuylistSettings control={businessDraft.control} disabled={businessDisabled} />
          )}
        </SettingsSection>
      )}
    </SettingsSections>
  );
}
