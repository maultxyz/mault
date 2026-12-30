import { useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import {
  CARD_CONDITIONS,
  CONDITION_MULTIPLIER_MAX,
  CONDITION_SCALES,
  conditionMultiplierLabel,
  DEFAULT_CONDITION_SCALE,
  PRICE_SOURCE_FIELDS,
  pricingTabOfBusinessField,
  selectableOrgPriceSources,
  type ConditionGradeLabels,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { useManapoolPricesEnabled } from "@/features/cards/api/use-manapool-prices-enabled";
import { Callout } from "@/components/ui/callout";
import { Input } from "@/components/ui/input";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { TabStrip } from "@/components/ui/tab-strip";
import { useToast } from "@/components/ui/toast-provider";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { useBusinessSettingsDraft } from "@/features/business/api/use-business-settings-draft";
import { useAutoRepriceAlertsEnabled } from "@/features/business/api/use-auto-reprice-alert";
import { usePriceReviewWork } from "@/features/business/api/use-price-review-work";
import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { BuylistSettings } from "@/features/business/components/buylist-settings";
import { PriceChangesSection } from "@/features/business/components/price-changes-section";
import { PriceWarningSettingsFields } from "@/features/business/components/price-warning-settings-fields";
import { MarketplacePricingSection } from "@/features/business/components/marketplace-pricing-section";
import { ReadyToListNotice } from "@/features/business/components/ready-to-list-notice";
import { PricingReviewLink } from "@/features/business/components/pricing-review-link";
import { PricingRulesOverview } from "@/features/business/components/pricing-rules-overview";
import { useOrgSettingsDraft } from "@/features/settings/api/use-org-settings-draft";
import { useCardmarketConditionsEnabled } from "@/hooks/use-condition-grades";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { PRICING_CHANGES_TAB, PRICING_SETTINGS_TABS } from "@/lib/constants/business";
import { CONDITION_MULTIPLIER_INPUT_WIDTH } from "@/lib/constants/settings";
import type { PricingSettingsPageProps, PricingSettingsTab } from "@/lib/interfaces/business";
import { SPACING } from "@/lib/constants/theme";

export function PricingSettingsPage({ title, initialTab }: PricingSettingsPageProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const draft = useOrgSettingsDraft();
  const hasCardmarketConditions = useCardmarketConditionsEnabled();
  const isManapoolPriceSourceReleased = useManapoolPricesEnabled();
  const draftConditionScale = useWatch({ control: draft.control, name: "conditionScale" });
  const conditionScale = hasCardmarketConditions ? draftConditionScale : DEFAULT_CONDITION_SCALE;
  const conditionLabels: ConditionGradeLabels = {
    tcgplayer: (condition) => t(`settings.conditions.${condition}`),
    cardmarket: (grade) => t(`cardDetail.cardmarketConditions.${grade}`),
  };
  const businessDraft = useBusinessSettingsDraft();
  const isSaving = draft.isSaving || businessDraft.isSaving;
  const disabled = draft.isLoading || isSaving || !draft.canManageOrgSettings;
  const businessDisabled = isSaving || !businessDraft.canManage;
  const [selectedTab, setTab] = useState<PricingSettingsTab>(initialTab ?? "selling");
  const isPriceChangesEnabled = useAutoRepriceAlertsEnabled();
  const isPriceWarningsEnabled = usePriceWarningsEnabled();
  const mobilePricing = useMobilePricing();
  const priceReview = usePriceReviewWork();
  const tabs = PRICING_SETTINGS_TABS.filter(
    (value) => value !== PRICING_CHANGES_TAB || isPriceChangesEnabled,
  );
  const tab = tabs.includes(selectedTab) ? selectedTab : "selling";
  const hasTabs = businessDraft.hasBusinessTools;
  const showsMarket = !hasTabs || tab === "market";
  const save = async () => {
    const isOrgFieldInvalid = draft.isDirty && (await draft.findInvalidField()) !== null;
    const businessFieldPath =
      !isOrgFieldInvalid && businessDraft.isDirty ? await businessDraft.findInvalidField() : null;
    if (isOrgFieldInvalid || businessFieldPath !== null) {
      setTab(businessFieldPath === null ? "market" : pricingTabOfBusinessField(businessFieldPath));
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
            onChange={setTab}
            items={tabs.map((value) => ({ value, label: t(`settings.pricing.tabs.${value}`) }))}
          />
        ) : undefined
      }
    >
      {hasTabs ? <ReadyToListNotice /> : null}
      {hasTabs && priceReview.views.length > 0 && !priceReview.isLoading ? (
        <PricingReviewLink views={priceReview.views} counts={priceReview.counts} />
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
                  {selectableOrgPriceSources(isManapoolPriceSourceReleased, field.value).map((source) => (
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
          {hasCardmarketConditions ? (
            <SettingsSection title={t("settings.conditionScale.heading")} description={t("settings.conditionScale.description")}>
              <Controller
                control={draft.control}
                name="conditionScale"
                render={({ field }) => (
                  <ListGroup>
                    {CONDITION_SCALES.map((scale) => (
                      <ListRow
                        key={scale}
                        title={t(`settings.conditionScale.scales.${scale}.name`)}
                        subtitle={t(`settings.conditionScale.scales.${scale}.grades`)}
                        selected={field.value === scale}
                        disabled={disabled}
                        onPress={() => field.onChange(scale)}
                      />
                    ))}
                  </ListGroup>
                )}
              />
              <AppText size="xs" tone="secondary">
                {t("settings.conditionScale.switchNote")}
              </AppText>
            </SettingsSection>
          ) : null}
          <SettingsSection title={t("settings.conditionPricing.heading")} description={t("settings.conditionPricing.description")}>
            <Controller
              control={draft.control}
              name="conditionMultipliers"
              render={({ field }) => (
                <ListGroup>
                  {CARD_CONDITIONS.map((condition) => (
                    <ListRow
                      key={condition}
                      title={conditionMultiplierLabel(condition, conditionScale, conditionLabels)}
                      rightIsInteractive
                      right={
                        <View style={{ width: CONDITION_MULTIPLIER_INPUT_WIDTH, flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                          <Input
                            accessibilityLabel={conditionMultiplierLabel(condition, conditionScale, conditionLabels)}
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
      {hasTabs && tab === PRICING_CHANGES_TAB ? <PriceChangesSection /> : null}
    </SettingsPage>
  );
}
