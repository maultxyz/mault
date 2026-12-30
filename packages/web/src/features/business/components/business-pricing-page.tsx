import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { SaveBar } from "@/components/save-bar";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useBusinessPricingTabs } from "@/features/business/api/use-business-pricing-tabs";
import { useFocusInvalidPricingField } from "@/features/business/api/use-focus-invalid-pricing-field";
import { usePriceChangeHistoryEnabled } from "@/features/business/api/use-price-change-history-enabled";
import { usePriceReviewViews } from "@/features/business/api/use-price-review-views";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { usePricingDrafts } from "@/features/business/api/use-pricing-drafts";
import { usePricingWorkspaceEnabled } from "@/features/business/api/use-pricing-preview";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { PriceWarningsCallout } from "@/features/business/components/price-warnings-callout";
import { PricingHeaderActions } from "@/features/business/components/pricing-header-actions";
import { ReadyToListNotice } from "@/features/business/components/ready-to-list-notice";
import { PricingReviewHistory } from "@/features/business/components/pricing-review-history";
import { PricingReviewLink } from "@/features/business/components/pricing-review-link";
import { PricingReviewUpdates } from "@/features/business/components/pricing-review-updates";
import { PricingReviewWarnings } from "@/features/business/components/pricing-review-warnings";
import { PricingTabSections } from "@/features/business/components/pricing-tab-sections";
import { PricingWorkspace } from "@/features/business/components/pricing-workspace";
import { requestedPricingView } from "@/features/business/lib/pricing-workspace";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_PRICING_CHANGES_TAB,
  BUSINESS_PRICING_DEFAULT_TAB,
  BUSINESS_PRICING_TAB_PARAM,
  BUSINESS_PRICING_UPDATES_TAB,
  PRICE_WARNINGS_PARAM,
  PRICE_WARNINGS_PARAM_VALUE,
  priceReviewPath,
} from "@/lib/constants/business";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import type { BusinessPricingTab, InvalidPricingField, PricingDraftsProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { formatCompactNumber, pricingTabOfBusinessField } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Navigate, useSearchParams } from "react-router-dom";

export function BusinessPricingPage() {
  const isMobile = useIsMobile();
  const isWorkspaceEnabled = usePricingWorkspaceEnabled();
  const drafts = usePricingDrafts();
  const { businessDraft } = drafts;
  if (!isMobile && isWorkspaceEnabled && (businessDraft.isLoading || businessDraft.canManage)) {
    return <PricingWorkspace drafts={drafts} />;
  }
  return <BusinessPricingTabbedPage drafts={drafts} />;
}

function BusinessPricingTabbedPage({ drafts }: PricingDraftsProps) {
  const { t, i18n } = useTranslation("business");
  const isMobile = useIsMobile();
  const { businessDraft } = drafts;
  const tabs = useBusinessPricingTabs();
  const priceReviewViews = usePriceReviewViews();
  const updateCount = usePriceUpdateCardCount();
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

  const requestedView = requestedPricingView(searchParams);
  const requestedReviewView = priceReviewViews.find(
    (view) =>
      view === requestedView ||
      (view === "review" && requestedView === "history" && !isPriceChangeHistoryEnabled),
  );
  if (isMobile && requestedReviewView) {
    return <Navigate to={priceReviewPath(requestedReviewView)} replace />;
  }

  return (
    <div ref={containerRef} className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader title={t("views.pricing")} subtitle={t("pricingPage.description")}>
          <BusinessMobileSectionTabs view="pricing" />
        </MobilePageHeader>
      ) : (
        <BusinessPageHeader
          view="pricing"
          description={t("pricingPage.description")}
          actions={
            <PricingHeaderActions
              canReprice={businessDraft.canManage}
              isDirty={drafts.isDirty}
              isLoading={businessDraft.isLoading}
            />
          }
        />
      )}
      <div className="flex w-full flex-col gap-4 p-4 md:gap-2 md:px-3 md:py-2">
        <ReadyToListNotice />
        {isMobile && priceReviewViews.length > 0 && <PricingReviewLink views={priceReviewViews} />}
        <div className="md:self-start">
          <ResponsiveSegmented<BusinessPricingTab>
            label={t("pricingPage.tabsLabel")}
            items={tabs.map((key) => ({
              key,
              label:
                key === BUSINESS_PRICING_UPDATES_TAB && updateCount > 0
                  ? `${t(`pricingPage.tabs.${key}`)} (${formatCompactNumber(updateCount, i18n.language)})`
                  : t(`pricingPage.tabs.${key}`),
            }))}
            value={tab}
            onChange={(next) => openTab(next, false)}
          />
        </div>
        {!isMobile && !showsPriceWarnings && (
          <PriceWarningsCallout onShowCards={() => openTab(BUSINESS_PRICING_CHANGES_TAB, true)} />
        )}
        {showsPriceWarnings ? (
          <PricingReviewWarnings
            onShowAllChanges={
              isPriceChangeHistoryEnabled ? () => openTab(BUSINESS_PRICING_CHANGES_TAB, false) : undefined
            }
          />
        ) : tab === BUSINESS_PRICING_CHANGES_TAB ? (
          <PricingReviewHistory />
        ) : tab === BUSINESS_PRICING_UPDATES_TAB ? (
          <PricingReviewUpdates />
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
