import {
  CARD_CONDITIONS,
  CARD_LANGUAGES,
  LANGUAGE_LABELS,
  PRICING_RULE_CARD_SCOPES,
  PRICING_RULE_FINISHES,
  PRICING_RULE_TREND_DAYS,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { usePricedCollectionOptions } from "@/features/business/api/use-priced-collection-options";
import { CommaListField } from "@/features/business/components/comma-list-field";
import { LabelledControl } from "@/features/business/components/labelled-control";
import { OptionPickerField } from "@/features/business/components/option-picker-field";
import { PricingRuleNumberField } from "@/features/business/components/pricing-rule-number-field";
import { gamesQueryOptions } from "@/features/games/api/games";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { PRICING_RULE_ANY_GAME_OPTION } from "@/lib/constants/business";
import type { PricingRuleStepProps } from "@/lib/interfaces/business";

export function PricingRuleCardsStep({ control, currency, stepNumber }: PricingRuleStepProps) {
  const { t } = useTranslation();
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const { data: billing } = useQuery(billingQueryOptions(useActiveOrgId()));
  const canMatchLanguages = billing?.featureFlags?.pricingRuleLanguages === true;
  const gameKey = useWatch({ control, name: "gameKey" });
  const collectionGuids = useWatch({ control, name: "collectionGuids" });
  const { isEnabled: canMatchCollections, options: collectionOptions } = usePricedCollectionOptions(
    gameKey,
    collectionGuids,
  );
  const coversAllCards = useWatch({ control, name: "coversAllCards" });
  const moreFilters = useWatch({
    control,
    name: ["minListingCount", "maxListingCount", "minTrendPercent", "maxTrendPercent"],
  });
  const noLimit = t("business.pricingRules.editor.noLimit");

  return (
    <SettingsSection
      title={`${stepNumber}. ${t("business.pricingRules.editor.cards.title")}`}
      description={t("business.pricingRules.editor.cards.description")}
    >
      <Controller
        control={control}
        name="coversAllCards"
        render={({ field }) => (
          <ListGroup>
            {PRICING_RULE_CARD_SCOPES.map((scope) => (
              <ListRow
                key={scope}
                title={t(`business.pricingRules.editor.cards.${scope}`)}
                subtitle={t(`business.pricingRules.editor.cards.${scope}Description`)}
                selected={field.value === (scope === "all")}
                onPress={() => field.onChange(scope === "all")}
              />
            ))}
          </ListGroup>
        )}
      />
      {coversAllCards ? null : (
        <>
          <Controller
            control={control}
            name="gameKey"
            render={({ field }) => (
              <OptionPickerField
                label={t("business.pricingRules.editor.cards.game")}
                placeholder={t("business.pricingRules.editor.cards.anyGame")}
                options={[
                  { value: PRICING_RULE_ANY_GAME_OPTION, label: t("business.pricingRules.editor.cards.anyGame") },
                  ...games.map((game) => ({ value: game.key, label: game.name })),
                ]}
                selected={[field.value || PRICING_RULE_ANY_GAME_OPTION]}
                onSelect={(value) => field.onChange(value === PRICING_RULE_ANY_GAME_OPTION ? "" : value)}
              />
            )}
          />
          {canMatchCollections ? (
            <Controller
              control={control}
              name="collectionGuids"
              render={({ field }) => (
                <OptionPickerField
                  label={t("business.pricingRules.editor.cards.collections")}
                  placeholder={t("business.reprice.allCollections")}
                  hint={t("business.pricingRules.editor.cards.collectionsHint")}
                  searchPlaceholder={t("business.pricingRules.editor.cards.collectionsSearch")}
                  options={collectionOptions}
                  selected={field.value}
                  staysOpenOnSelect
                  onSelect={(value) =>
                    field.onChange(
                      field.value.includes(value)
                        ? field.value.filter((guid) => guid !== value)
                        : [...field.value, value],
                    )
                  }
                />
              )}
            />
          ) : null}
          <Controller
            control={control}
            name="finish"
            render={({ field }) => (
              <LabelledControl label={t("business.pricingRules.editor.cards.finish")}>
                <SegmentedControl
                  options={PRICING_RULE_FINISHES.map((finish) => ({
                    value: finish,
                    label: t(`business.pricingRules.finishes.${finish}`),
                  }))}
                  value={field.value}
                  onChange={field.onChange}
                />
              </LabelledControl>
            )}
          />
          <PricingRuleNumberField
            control={control}
            name="minBasePrice"
            label={t("business.pricingRules.editor.cards.minValue", { currency })}
            placeholder={noLimit}
          />
          <PricingRuleNumberField
            control={control}
            name="maxBasePrice"
            label={t("business.pricingRules.editor.cards.maxValue", { currency })}
            placeholder={noLimit}
          />
          <Controller
            control={control}
            name="conditions"
            render={({ field }) => (
              <OptionPickerField
                label={t("business.pricingRules.editor.cards.conditions")}
                placeholder={t("business.pricingRules.finishes.any")}
                hint={t("business.pricingRules.editor.cards.conditionsHint")}
                options={CARD_CONDITIONS.map((condition) => ({
                  value: condition,
                  label: t(`business.pricingRules.conditions.${condition}`),
                }))}
                selected={field.value}
                staysOpenOnSelect
                onSelect={(value) =>
                  field.onChange(
                    CARD_CONDITIONS.filter((entry) => (entry === value) !== field.value.includes(entry)),
                  )
                }
              />
            )}
          />
          {canMatchLanguages ? (
            <Controller
              control={control}
              name="languages"
              render={({ field }) => (
                <OptionPickerField
                  label={t("business.pricingRules.editor.cards.languages")}
                  placeholder={t("business.pricingRules.finishes.any")}
                  hint={t("business.pricingRules.editor.cards.languagesHint")}
                  options={CARD_LANGUAGES.map((language) => ({
                    value: language,
                    label: LANGUAGE_LABELS[language] ?? language,
                  }))}
                  selected={field.value}
                  staysOpenOnSelect
                  onSelect={(value) =>
                    field.onChange(
                      CARD_LANGUAGES.filter((entry) => (entry === value) !== field.value.includes(entry)),
                    )
                  }
                />
              )}
            />
          ) : null}
          <Controller
            control={control}
            name="setCodes"
            render={({ field }) => (
              <CommaListField
                label={t("business.pricingRules.editor.cards.sets")}
                placeholder={t("business.pricingRules.editor.cards.setsPlaceholder")}
                hint={t("business.pricingRules.editor.cards.setsHint")}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="rarities"
            render={({ field }) => (
              <CommaListField
                label={t("business.pricingRules.editor.cards.rarities")}
                placeholder={t("business.pricingRules.editor.cards.raritiesPlaceholder")}
                hint={t("business.pricingRules.editor.cards.raritiesHint")}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <CollapsibleSection
            title={t("business.pricingRules.editor.cards.moreFilters")}
            initiallyOpen={moreFilters.some((value) => value != null)}
          >
            <AppText size="sm" weight="medium" accessibilityRole="header">
              {t("business.pricingRules.editor.cards.listingsTitle")}
            </AppText>
            <AppText size="xs" tone="secondary">
              {t("business.pricingRules.editor.cards.listingsHint")}
            </AppText>
            <PricingRuleNumberField
              control={control}
              name="minListingCount"
              label={t("business.pricingRules.editor.cards.minListings")}
              placeholder={noLimit}
            />
            <PricingRuleNumberField
              control={control}
              name="maxListingCount"
              label={t("business.pricingRules.editor.cards.maxListings")}
              placeholder={noLimit}
            />
            <AppText size="sm" weight="medium" accessibilityRole="header">
              {t("business.pricingRules.editor.cards.trendTitle")}
            </AppText>
            <AppText size="xs" tone="secondary">
              {t("business.pricingRules.editor.cards.trendHint")}
            </AppText>
            <Controller
              control={control}
              name="trendDays"
              render={({ field }) => (
                <LabelledControl label={t("business.pricingRules.editor.cards.trendDays")}>
                  <SegmentedControl
                    options={PRICING_RULE_TREND_DAYS.map((days) => ({
                      value: String(days),
                      label: t(`business.pricingRules.trendDays.${days}`),
                    }))}
                    value={String(field.value)}
                    onChange={(value) => field.onChange(Number(value))}
                  />
                </LabelledControl>
              )}
            />
            <PricingRuleNumberField
              control={control}
              name="minTrendPercent"
              allowsNegative
              label={t("business.pricingRules.editor.cards.minTrend")}
              placeholder={noLimit}
            />
            <PricingRuleNumberField
              control={control}
              name="maxTrendPercent"
              allowsNegative
              label={t("business.pricingRules.editor.cards.maxTrend")}
              placeholder={noLimit}
            />
          </CollapsibleSection>
        </>
      )}
    </SettingsSection>
  );
}
