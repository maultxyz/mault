import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import {
  CARD_CONDITIONS,
  CONDITION_MULTIPLIER_MAX,
  PRICE_SOURCE_FIELDS,
  PRICE_SOURCES,
  pricingTabOfBusinessField,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Input } from "@/components/ui/input";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { TabStrip } from "@/components/ui/tab-strip";
import { useToast } from "@/components/ui/toast-provider";
import { pricingInventorySummaryQueryOptions } from "@/features/business/api/pricing-rules";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { useBusinessSettingsDraft } from "@/features/business/api/use-business-settings-draft";
import { useAutoRepriceAlertsEnabled } from "@/features/business/api/use-auto-reprice-alert";
import { useMarketplacePriceUpdatesEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { usePriceWarningsEnabled, usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import { BuylistSettings } from "@/features/business/components/buylist-settings";
import { MarketplacePriceUpdatesSection } from "@/features/business/components/marketplace-price-updates-section";
import { PriceChangesSection } from "@/features/business/components/price-changes-section";
import { PriceWarningSettingsFields } from "@/features/business/components/price-warning-settings-fields";
import { PriceWarningsSection } from "@/features/business/components/price-warnings-section";
import { MarketplacePricingSection } from "@/features/business/components/marketplace-pricing-section";
import { PricingReviewLink } from "@/features/business/components/pricing-review-link";
import { PricingRulesOverview } from "@/features/business/components/pricing-rules-overview";
import { useOrgSettingsDraft } from "@/features/settings/api/use-org-settings-draft";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { PRICING_CHANGES_TAB, PRICING_SETTINGS_TABS, PRICING_UPDATES_TAB } from "@/lib/constants/business";
import { CONDITION_MULTIPLIER_INPUT_WIDTH } from "@/lib/constants/settings";
import type { PricingSettingsPageProps, PricingSettingsTab } from "@/lib/interfaces/business";
import { SPACING } from "@/lib/constants/theme";

export function PricingSettingsPage({ title, initialTab, opensPriceWarnings = false }: PricingSettingsPageProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const draft = useOrgSettingsDraft();
  const businessDraft = useBusinessSettingsDraft();
  const isSaving = draft.isSaving || businessDraft.isSaving;
  const disabled = draft.isLoading || isSaving || !draft.canManageOrgSettings;
  const businessDisabled = isSaving || !businessDraft.canManage;
  const [selectedTab, setTab] = useState<PricingSettingsTab>(initialTab ?? "selling");
  const isPriceUpdatesEnabled = useMarketplacePriceUpdatesEnabled();
  const isPriceChangesEnabled = useAutoRepriceAlertsEnabled();
  const isPriceWarningsEnabled = usePriceWarningsEnabled();
  const priceWarningCount = usePriceWarningSummary()?.count ?? 0;
  const [showsOnlyWarnings, setShowsOnlyWarnings] = useState(opensPriceWarnings);
  const mobilePricing = useMobilePricing();
  const pricingSummary = useQuery(
    pricingInventorySummaryQueryOptions(useActiveOrgId(), mobilePricing.canReviewPrices),
  );
  const attentionCounts = pricingSummary.data?.attention;
  const tabs = PRICING_SETTINGS_TABS.filter((value) => {
    if (value === PRICING_UPDATES_TAB) return isPriceUpdatesEnabled;
    if (value === PRICING_CHANGES_TAB) return isPriceChangesEnabled || isPriceWarningsEnabled;
    return true;
  });
  const tab = tabs.includes(selectedTab) ? selectedTab : "selling";
  const hasTabs = businessDraft.hasBusinessTools;
  const showsMarket = !hasTabs || tab === "market";
  const showsPriceWarnings =
    hasTabs &&
    tab === PRICING_CHANGES_TAB &&
    isPriceWarningsEnabled &&
    (showsOnlyWarnings || !isPriceChangesEnabled);
  const openTab = (nextTab: PricingSettingsTab, onlyWarnings: boolean) => {
    setShowsOnlyWarnings(onlyWarnings);
    setTab(nextTab);
  };
  const save = async () => {
    const isOrgFieldInvalid = draft.isDirty && (await draft.findInvalidField()) !== null;
    const businessFieldPath =
      !isOrgFieldInvalid && businessDraft.isDirty ? await businessDraft.findInvalidField() : null;
    if (isOrgFieldInvalid || businessFieldPath !== null) {
      openTab(businessFieldPath === null ? "market" : pricingTabOfBusinessField(businessFieldPath), false);
      const message = t("settings.draft.fixHighlighted");
      AccessibilityInfo.announceForAccessibility(message);
      showToast({ message, tone: "destructive" });
      return;
    }
    if (draft.isDirty) draft.save();
    if (businessDraft.isDirty) businessDraft.save();
  };
  return (
    <SettingsPage
      title={title}
      isLoading={draft.isLoading || businessDraft.isLoading}
      isLoadError={draft.isLoadError || businessDraft.isLoadError}
      isRetryingLoad={draft.isRetryingLoad || businessDraft.isRetryingLoad}
      onRetryLoad={() => {
        if (draft.isLoadError) draft.retryLoad();
        if (businessDraft.isLoadError) businessDraft.retryLoad();
      }}
      onRefresh={draft.refresh}
      isDirty={draft.isDirty || businessDraft.isDirty}
      isSaving={isSaving}
      saveError={draft.saveError || businessDraft.saveError}
      onSave={() => void save()}
      onDiscard={() => {
        draft.discard();
        businessDraft.discard();
      }}
      tabs={
        hasTabs ? (
          <TabStrip<PricingSettingsTab>
            value={tab}
            onChange={(value) => openTab(value, false)}
            items={tabs.map((value) => ({ value, label: t(`settings.pricing.tabs.${value}`) }))}
          />
        ) : undefined
      }
    >
      {hasTabs && !showsPriceWarnings && priceWarningCount > 0 ? (
        <Callout
          tone="warning"
          title={t("business.priceWarnings.callout", { count: priceWarningCount })}
          action={
            <Button
              label={t("business.priceWarnings.showCards")}
              variant="secondary"
              onPress={() => openTab(PRICING_CHANGES_TAB, true)}
            />
          }
        />
      ) : null}
      {hasTabs && !showsPriceWarnings && mobilePricing.canReviewPrices && attentionCounts ? (
        <PricingReviewLink counts={attentionCounts} />
      ) : null}
      {showsMarket ? (
        <>
          <SettingsSection title={t("settings.pricing.heading")} description={t("settings.pricing.description")}>
            {!draft.isLoading && !draft.canManageOrgSettings ? (
              <Callout tone="info" title={t("settings.business.managersOnly")} />
            ) : null}
            <Controller
              control={draft.control}
              name="priceSource"
              render={({ field }) => (
                <ListGroup>
                  {PRICE_SOURCES.map((source) => (
                    <ListRow
                      key={source}
                      title={t(`settings.pricing.sources.${source}`)}
                      value={PRICE_SOURCE_FIELDS[source].currency}
                      selected={field.value === source}
                      disabled={disabled}
                      onPress={() => field.onChange(source)}
                    />
                  ))}
                </ListGroup>
              )}
            />
          </SettingsSection>
          <SettingsSection title={t("settings.conditionPricing.heading")} description={t("settings.conditionPricing.description")}>
            <Controller
              control={draft.control}
              name="conditionMultipliers"
              render={({ field }) => (
                <ListGroup>
                  {CARD_CONDITIONS.map((condition) => (
                    <ListRow
                      key={condition}
                      title={t(`settings.conditions.${condition}`)}
                      rightIsInteractive
                      right={
                        <View style={{ width: CONDITION_MULTIPLIER_INPUT_WIDTH, flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                          <Input
                            accessibilityLabel={t(`settings.conditions.${condition}`)}
                            keyboardType="number-pad"
                            maxLength={3}
                            editable={!disabled && condition !== "NM"}
                            value={String(field.value[condition])}
                            onChangeText={(text) => {
                              const value = Math.min(CONDITION_MULTIPLIER_MAX, Number(text.replace(/\D/g, "") || 0));
                              field.onChange({ ...field.value, [condition]: value });
                            }}
                          />
                          <AppText tone="secondary">{t("settings.percentSuffix")}</AppText>
                        </View>
                      }
                    />
                  ))}
                </ListGroup>
              )}
            />
            <AppText size="xs" tone="secondary">
              {t("settings.conditionPricing.baseNote")}
            </AppText>
          </SettingsSection>
        </>
      ) : null}
      {hasTabs && tab !== "market" && tab !== PRICING_CHANGES_TAB && !businessDraft.canManage ? (
        <Callout tone="info" title={t("settings.pricing.businessManagersOnly")} />
      ) : null}
      {hasTabs && tab === "selling" ? (
        <PricingRulesOverview
          control={businessDraft.control}
          disabled={businessDisabled}
          savedSell={businessDraft.savedSell}
          hasUnsavedChanges={businessDraft.isDirty}
        />
      ) : null}
      {hasTabs && tab === "selling" && isPriceWarningsEnabled ? (
        <PriceWarningSettingsFields
          control={businessDraft.control}
          disabled={businessDisabled}
          canHoldPrices={mobilePricing.canHoldPrices}
        />
      ) : null}
      {hasTabs && tab === "selling" && mobilePricing.canPriceMarketplaces ? (
        <MarketplacePricingSection control={businessDraft.control} disabled={businessDisabled} />
      ) : null}
      {hasTabs && tab === "buying" ? (
        <BuylistSettings control={businessDraft.control} disabled={businessDisabled} />
      ) : null}
      {hasTabs && tab === PRICING_UPDATES_TAB && businessDraft.canManage ? <MarketplacePriceUpdatesSection /> : null}
      {showsPriceWarnings ? (
        <PriceWarningsSection
          onShowAllChanges={isPriceChangesEnabled ? () => openTab(PRICING_CHANGES_TAB, false) : null}
        />
      ) : null}
      {hasTabs && tab === PRICING_CHANGES_TAB && !showsPriceWarnings ? <PriceChangesSection /> : null}
    </SettingsPage>
  );
}
