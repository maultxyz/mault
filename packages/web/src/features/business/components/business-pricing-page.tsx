import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { SaveBar } from "@/components/save-bar";
import { SettingsSections } from "@/components/settings-section";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useBusinessPricingTabs } from "@/features/business/api/use-business-pricing-tabs";
import { useFocusInvalidPricingField } from "@/features/business/api/use-focus-invalid-pricing-field";
import { usePhonePricing } from "@/features/business/api/use-phone-pricing";
import { usePriceChangeHistoryEnabled } from "@/features/business/api/use-price-change-history-enabled";
import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { usePricingDrafts } from "@/features/business/api/use-pricing-drafts";
import { usePricingWorkspaceEnabled } from "@/features/business/api/use-pricing-preview";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { MarketplacePriceUpdates } from "@/features/business/components/marketplace-price-updates";
import { PriceChangeReportView } from "@/features/business/components/price-change-report";
import { PriceWarningReport } from "@/features/business/components/price-warning-report";
import { PriceWarningsCallout } from "@/features/business/components/price-warnings-callout";
import { PricingReviewLink } from "@/features/business/components/pricing-review-link";
import { PricingTabSections } from "@/features/business/components/pricing-tab-sections";
import { PricingWorkspace } from "@/features/business/components/pricing-workspace";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_PRICING_CHANGES_TAB,
  BUSINESS_PRICING_DEFAULT_TAB,
  BUSINESS_PRICING_TAB_PARAM,
  BUSINESS_PRICING_UPDATES_TAB,
  PRICE_WARNINGS_PARAM,
  PRICE_WARNINGS_PARAM_VALUE,
} from "@/lib/constants/business";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import type { BusinessPricingTab, InvalidPricingField, PricingDraftsProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { pricingTabOfBusinessField } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

export function BusinessPricingPage() {
  const isMobile = useIsMobile();
  const isWorkspaceEnabled = usePricingWorkspaceEnabled();
  const drafts = usePricingDrafts();
  const { businessDraft } = drafts;
  if (!isMobile && isWorkspaceEnabled && (businessDraft.isLoading || businessDraft.canManage)) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <BusinessPageHeader view="pricing" />
        <PricingWorkspace drafts={drafts} />
      </div>
    );
  }
  return <BusinessPricingTabbedPage drafts={drafts} />;
}

function BusinessPricingTabbedPage({ drafts }: PricingDraftsProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const tabs = useBusinessPricingTabs();
  const { canReviewPrices } = usePhonePricing();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab =
    tabs.find((key) => key === searchParams.get(BUSINESS_PRICING_TAB_PARAM)) ??
    BUSINESS_PRICING_DEFAULT_TAB;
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

  const tabOfInvalidField = ({ draft, path }: InvalidPricingField): BusinessPricingTab =>
    draft === "org" ? "market" : pricingTabOfBusinessField(path);
  const { containerRef, setInvalidField } = useFocusInvalidPricingField(
    (field) => tabOfInvalidField(field) === tab,
  );
  const save = async () => {
    const invalidField = await drafts.save();
    if (!invalidField) return;
    setInvalidField(invalidField);
    const invalidTab = tabOfInvalidField(invalidField);
    if (invalidTab !== tab) openTab(invalidTab, false);
  };

  return (
    <div ref={containerRef} className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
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
        {!showsPriceWarnings && canReviewPrices && <PricingReviewLink />}
        {showsPriceWarnings ? (
          <PriceWarningReport
            onShowAllChanges={
              isPriceChangeHistoryEnabled ? () => openTab(BUSINESS_PRICING_CHANGES_TAB, false) : null
            }
          />
        ) : tab === BUSINESS_PRICING_CHANGES_TAB ? (
          <PriceChangeReportView />
        ) : tab === BUSINESS_PRICING_UPDATES_TAB ? (
          <SettingsSections>
            <MarketplacePriceUpdates />
          </SettingsSections>
        ) : (
          <PricingTabSections tab={tab} drafts={drafts} />
        )}
      </div>
      <SaveBar
        show={drafts.isDirty}
        isSaving={drafts.isSaving}
        onSave={() => void save()}
        onDiscard={drafts.discard}
      />
      <UnsavedChangesGuard isDirty={drafts.isDirty} onDiscard={drafts.discard} />
    </div>
  );
}
