import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Callout } from "@/components/callout";
import { MarketPricingSections } from "@/components/market-pricing-sections";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { SaveBar } from "@/components/save-bar";
import { SettingsSection, SettingsSections } from "@/components/settings-section";
import { SkeletonStatus } from "@/components/skeleton-status";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useBusinessPricingTabs } from "@/features/business/api/use-business-pricing-tabs";
import { useBusinessSettingsDraft } from "@/features/business/api/use-business-settings-draft";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { BusinessTour } from "@/features/business/components/business-tour";
import { BuylistSettings } from "@/features/business/components/buylist-settings";
import { MarketplacePriceUpdates } from "@/features/business/components/marketplace-price-updates";
import { PriceChangeReportView } from "@/features/business/components/price-change-report";
import { PriceWarningReport } from "@/features/business/components/price-warning-report";
import { PriceWarningsCallout } from "@/features/business/components/price-warnings-callout";
import { PriceWarningSettingsFields } from "@/features/business/components/price-warning-settings-fields";
import { PricingRulesSettings } from "@/features/business/components/pricing-rules-settings";
import {
  BuylistSettingsSkeleton,
  PricingRulesSettingsSkeleton,
} from "@/features/business/components/pricing-settings-skeletons";
import { PRICING_RULES_TOUR } from "@/features/business/lib/business-tours";
import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { usePriceChangeHistoryEnabled } from "@/features/business/api/use-price-change-history-enabled";
import { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_PRICING_CHANGES_TAB,
  BUSINESS_PRICING_DEFAULT_TAB,
  BUSINESS_PRICING_TAB_PARAM,
  PRICE_WARNINGS_PARAM,
  PRICE_WARNINGS_PARAM_VALUE,
} from "@/lib/constants/business";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import type { BusinessPricingTab } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

export function BusinessPricingPage() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const tabs = useBusinessPricingTabs();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab =
    tabs.find((key) => key === searchParams.get(BUSINESS_PRICING_TAB_PARAM)) ??
    BUSINESS_PRICING_DEFAULT_TAB;
  const orgDraft = useOrgSettingsDraft();
  const businessDraft = useBusinessSettingsDraft();
  const businessDisabled =
    businessDraft.isLoading || businessDraft.isSaving || !businessDraft.canManage;
  const isDirty = orgDraft.isDirty || businessDraft.isDirty;
  const save = () => {
    if (orgDraft.isDirty) orgDraft.save();
    if (businessDraft.isDirty) businessDraft.save();
  };
  const discard = () => {
    orgDraft.discard();
    businessDraft.discard();
  };
  const isPriceWarningsEnabled = usePriceWarningsEnabled();
  const isPriceChangeHistoryEnabled = usePriceChangeHistoryEnabled();
  const showsPriceWarnings =
    tab === BUSINESS_PRICING_CHANGES_TAB &&
    isPriceWarningsEnabled &&
    (!isPriceChangeHistoryEnabled ||
      searchParams.get(PRICE_WARNINGS_PARAM) === PRICE_WARNINGS_PARAM_VALUE);
  const openTab = (next: BusinessPricingTab, onlyPriceWarnings: boolean) =>
    setSearchParams(
      (params) => {
        params.set(BUSINESS_PRICING_TAB_PARAM, next);
        if (onlyPriceWarnings) params.set(PRICE_WARNINGS_PARAM, PRICE_WARNINGS_PARAM_VALUE);
        else params.delete(PRICE_WARNINGS_PARAM);
        return params;
      },
      { replace: true },
    );
  const showsManagersOnly =
    (tab === "selling" || tab === "buying") && !businessDraft.isLoading && !businessDraft.canManage;

  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader title={t("views.pricing")} subtitle={t("pricingPage.description")}>
          <BusinessMobileSectionTabs view="pricing" />
        </MobilePageHeader>
      ) : (
        <BusinessPageHeader view="pricing" description={t("pricingPage.description")} />
      )}
      <div className="flex w-full flex-col gap-4 p-4 md:gap-2 md:px-3 md:py-2">
        <div className="md:self-start">
          <ResponsiveSegmented<BusinessPricingTab>
            label={t("pricingPage.tabsLabel")}
            items={tabs.map((key) => ({ key, label: t(`pricingPage.tabs.${key}`) }))}
            value={tab}
            onChange={(next) => openTab(next, false)}
          />
        </div>
        {!showsPriceWarnings && (
          <PriceWarningsCallout onShowCards={() => openTab(BUSINESS_PRICING_CHANGES_TAB, true)} />
        )}
        {showsPriceWarnings ? (
          <PriceWarningReport
            onShowAllChanges={
              isPriceChangeHistoryEnabled ? () => openTab(BUSINESS_PRICING_CHANGES_TAB, false) : null
            }
          />
        ) : tab === BUSINESS_PRICING_CHANGES_TAB ? (
          <PriceChangeReportView />
        ) : tab === "updates" ? (
          <SettingsSections>
            <MarketplacePriceUpdates />
          </SettingsSections>
        ) : (
          <SettingsSections>
            {tab === "market" && <MarketPricingSections draft={orgDraft} />}
            {showsManagersOnly && <Callout variant="info">{t("settings.managersOnly")}</Callout>}
            {tab === "selling" && (
              <SettingsSection
                heading={t("pricingRules.heading")}
                description={t("pricingRules.description")}
                action={isMobile ? undefined : <BusinessTour tour={PRICING_RULES_TOUR} />}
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
            {tab === "selling" && isPriceWarningsEnabled && !businessDraft.isLoading && (
              <SettingsSection
                heading={t("priceWarnings.settings.heading")}
                description={t("priceWarnings.settings.description")}
              >
                <PriceWarningSettingsFields control={businessDraft.control} disabled={businessDisabled} />
              </SettingsSection>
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
        )}
      </div>
      <SaveBar
        show={isDirty}
        isSaving={orgDraft.isSaving || businessDraft.isSaving}
        onSave={save}
        onDiscard={discard}
      />
      <UnsavedChangesGuard isDirty={isDirty} onDiscard={discard} />
    </div>
  );
}
