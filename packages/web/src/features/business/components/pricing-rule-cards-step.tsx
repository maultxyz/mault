import { OptionCard } from "@/components/option-card";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CommaListInput } from "@/features/business/components/comma-list-input";
import { SourceChecklist } from "@/features/business/components/source-checklist";
import { usePricedCollectionOptions } from "@/features/business/api/use-priced-collection-options";
import {
  PricingRuleNumberField,
  PricingRuleStep,
} from "@/features/business/components/pricing-rule-fields";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { gamesQueryOptions } from "@/features/games/api/games";
import { PricingRuleStepLayoutContext } from "@/features/business/lib/pricing-rule-step-layout";
import { PRICING_RULE_ANY_GAME_OPTION } from "@/lib/constants/business";
import type { PricingRuleFormSectionProps } from "@/lib/interfaces/business";
import {
  CARD_CONDITIONS,
  cardmarketConditionsOfUsCondition,
  CARD_LANGUAGES,
  LANGUAGE_LABELS,
  PRICING_RULE_CARD_SCOPES,
  PRICING_RULE_FINISHES,
  PRICING_RULE_TREND_DAYS,
} from "@magic-vault/shared";
import { IconChevronDown, IconFilter, IconStack2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useContext, useId, useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useConditionScale } from "@/hooks/use-condition-scale";

export function PricingRuleCardsStep({ control, currency, stepNumber }: PricingRuleFormSectionProps) {
  const { t } = useTranslation("business");
  const conditionScale = useConditionScale();
  const id = useId();
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const canMatchLanguages = useFeatureFlag("pricingRuleLanguages");
  const gameKey = useWatch({ control, name: "gameKey" });
  const collectionGuids = useWatch({ control, name: "collectionGuids" });
  const { isEnabled: canMatchCollections, options: collectionOptions } = usePricedCollectionOptions(
    gameKey,
    collectionGuids,
  );
  const coversAllCards = useWatch({ control, name: "coversAllCards" });
  const minListingCount = useWatch({ control, name: "minListingCount" });
  const maxListingCount = useWatch({ control, name: "maxListingCount" });
  const minTrendPercent = useWatch({ control, name: "minTrendPercent" });
  const maxTrendPercent = useWatch({ control, name: "maxTrendPercent" });
  const isStages = useContext(PricingRuleStepLayoutContext) === "stages";
  const languages = useWatch({ control, name: "languages" });
  const [showsMoreFilters, setShowsMoreFilters] = useState(
    [minListingCount, maxListingCount, minTrendPercent, maxTrendPercent].some((value) => value != null) ||
      (isStages && canMatchLanguages && languages.length > 0),
  );

  const languageFilter = canMatchLanguages && (
    <Controller
      control={control}
      name="languages"
      render={({ field }) => (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-control font-medium">{t("pricingRules.editor.cards.languages")}</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {CARD_LANGUAGES.map((language) => {
              const checkboxId = `${id}-language-${language}`;
              return (
                <div key={language} className="flex items-center gap-2">
                  <Checkbox
                    id={checkboxId}
                    checked={field.value.includes(language)}
                    onCheckedChange={(checked) =>
                      field.onChange(
                        checked === true
                          ? CARD_LANGUAGES.filter(
                              (entry) => entry === language || field.value.includes(entry),
                            )
                          : field.value.filter((entry) => entry !== language),
                      )
                    }
                  />
                  <label htmlFor={checkboxId} className="text-control">
                    {LANGUAGE_LABELS[language] ?? language}
                  </label>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-foreground/70">{t("pricingRules.editor.cards.languagesHint")}</p>
        </fieldset>
      )}
    />
  );

  return (
    <PricingRuleStep
      number={stepNumber}
      title={t("pricingRules.editor.cards.title")}
      stageTitle={t("pricingWorkspace.stages.cards")}
      description={t("pricingRules.editor.cards.description")}
      dataTour="pricing-rule-cards"
    >
      <Controller
        control={control}
        name="coversAllCards"
        render={({ field }) =>
          isStages ? (
            <ResponsiveSegmented
              label={t("pricingWorkspace.stages.cards")}
              items={PRICING_RULE_CARD_SCOPES.map((scope) => ({
                key: scope,
                label: t(`pricingRules.editor.cards.${scope}`),
              }))}
              value={field.value ? "all" : "some"}
              onChange={(scope) => field.onChange(scope === "all")}
            />
          ) : (
            <div
              role="radiogroup"
              aria-label={t("pricingRules.editor.cards.title")}
              className="grid gap-2 md:grid-cols-2"
            >
              <OptionCard
                icon={IconStack2}
                title={t("pricingRules.editor.cards.all")}
                description={t("pricingRules.editor.cards.allDescription")}
                selected={field.value}
                onSelect={() => field.onChange(true)}
              />
              <OptionCard
                icon={IconFilter}
                title={t("pricingRules.editor.cards.some")}
                description={t("pricingRules.editor.cards.someDescription")}
                selected={!field.value}
                onSelect={() => field.onChange(false)}
              />
            </div>
          )
        }
      />
      {!coversAllCards && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-4">
            <Controller
              control={control}
              name="gameKey"
              render={({ field }) => (
                <Field className="w-56 max-w-full">
                  <FieldLabel htmlFor={`${id}-game`}>{t("pricingRules.editor.cards.game")}</FieldLabel>
                  <Select
                    value={field.value || PRICING_RULE_ANY_GAME_OPTION}
                    onValueChange={(value) =>
                      field.onChange(!value || value === PRICING_RULE_ANY_GAME_OPTION ? "" : value)
                    }
                  >
                    <SelectTrigger id={`${id}-game`} className="w-full">
                      <SelectValue>
                        {games.find((game) => game.key === field.value)?.name ??
                          t("pricingRules.editor.cards.anyGame")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={PRICING_RULE_ANY_GAME_OPTION}>
                        {t("pricingRules.editor.cards.anyGame")}
                      </SelectItem>
                      {games.map((game) => (
                        <SelectItem key={game.key} value={game.key}>
                          {game.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Controller
              control={control}
              name="finish"
              render={({ field }) => (
                <div className="flex flex-col gap-1.5">
                  <span aria-hidden="true" className="text-control font-medium">
                    {t("pricingRules.editor.cards.finish")}
                  </span>
                  <ResponsiveSegmented
                    label={t("pricingRules.editor.cards.finish")}
                    items={PRICING_RULE_FINISHES.map((finish) => ({
                      key: finish,
                      label: t(`pricingRules.finishes.${finish}`),
                    }))}
                    value={field.value}
                    onChange={field.onChange}
                  />
                </div>
              )}
            />
          </div>
          {canMatchCollections && (
            <Controller
              control={control}
              name="collectionGuids"
              render={({ field }) => (
                <div className="w-full max-w-md">
                  <SourceChecklist
                    idPrefix={`${id}-collection`}
                    label={t("pricingRules.editor.cards.collections")}
                    hint={t("pricingRules.editor.cards.collectionsHint")}
                    options={collectionOptions}
                    value={field.value}
                    onChange={field.onChange}
                  />
                </div>
              )}
            />
          )}
          <div className="flex flex-wrap gap-4">
            <PricingRuleNumberField
              control={control}
              name="minBasePrice"
              label={t("pricingRules.editor.cards.minValue", { currency })}
              step={0.01}
              placeholder={t("pricingRules.editor.noLimit")}
            />
            <PricingRuleNumberField
              control={control}
              name="maxBasePrice"
              label={t("pricingRules.editor.cards.maxValue", { currency })}
              step={0.01}
              placeholder={t("pricingRules.editor.noLimit")}
            />
          </div>
          <Controller
            control={control}
            name="conditions"
            render={({ field }) => (
              <fieldset className="flex flex-col gap-1.5">
                <legend className="text-control font-medium">{t("pricingRules.editor.cards.conditions")}</legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {CARD_CONDITIONS.map((condition) => {
                    const checkboxId = `${id}-condition-${condition}`;
                    return (
                      <div key={condition} className="flex items-center gap-2">
                        <Checkbox
                          id={checkboxId}
                          checked={field.value.includes(condition)}
                          onCheckedChange={(checked) =>
                            field.onChange(
                              checked === true
                                ? CARD_CONDITIONS.filter(
                                    (entry) => entry === condition || field.value.includes(entry),
                                  )
                                : field.value.filter((entry) => entry !== condition),
                            )
                          }
                        />
                        <label htmlFor={checkboxId} className="text-control">
                          {t(`pricingRules.conditions.${condition}`)}
                          {conditionScale === "cardmarket" && (
                            <span className="text-foreground/70">
                              {" "}
                              ({cardmarketConditionsOfUsCondition(condition).join(", ")})
                            </span>
                          )}
                        </label>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-foreground/70">{t("pricingRules.editor.cards.conditionsHint")}</p>
              </fieldset>
            )}
          />
          {!isStages && languageFilter}
          <div className="flex flex-wrap gap-4">
            <Controller
              control={control}
              name="setCodes"
              render={({ field }) => (
                <Field className="w-64 max-w-full">
                  <FieldLabel htmlFor={`${id}-sets`}>{t("pricingRules.editor.cards.sets")}</FieldLabel>
                  <CommaListInput
                    id={`${id}-sets`}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={t("pricingRules.editor.cards.setsPlaceholder")}
                    aria-describedby={`${id}-sets-hint`}
                  />
                  <FieldDescription id={`${id}-sets-hint`}>
                    {t("pricingRules.editor.cards.setsHint")}
                  </FieldDescription>
                </Field>
              )}
            />
            <Controller
              control={control}
              name="rarities"
              render={({ field }) => (
                <Field className="w-64 max-w-full">
                  <FieldLabel htmlFor={`${id}-rarities`}>{t("pricingRules.editor.cards.rarities")}</FieldLabel>
                  <CommaListInput
                    id={`${id}-rarities`}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={t("pricingRules.editor.cards.raritiesPlaceholder")}
                    aria-describedby={`${id}-rarities-hint`}
                  />
                  <FieldDescription id={`${id}-rarities-hint`}>
                    {t("pricingRules.editor.cards.raritiesHint")}
                  </FieldDescription>
                </Field>
              )}
            />
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <Button
                variant="ghost"
                aria-expanded={showsMoreFilters}
                aria-controls={`${id}-more`}
                onClick={() => setShowsMoreFilters((shows) => !shows)}
              >
                <IconChevronDown
                  className={showsMoreFilters ? "rotate-180" : undefined}
                />
                {t("pricingRules.editor.cards.moreFilters")}
              </Button>
            </div>
            {showsMoreFilters && (
              <div id={`${id}-more`} className="flex flex-col gap-4 rounded-lg bg-foreground/6 p-3">
                {isStages && languageFilter}
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">{t("pricingRules.editor.cards.listingsTitle")}</p>
                  <p className="text-xs text-foreground/70">{t("pricingRules.editor.cards.listingsHint")}</p>
                  <div className="flex flex-wrap gap-4">
                    <PricingRuleNumberField
                      control={control}
                      name="minListingCount"
                      label={t("pricingRules.editor.cards.minListings")}
                      step={1}
                      placeholder={t("pricingRules.editor.noLimit")}
                    />
                    <PricingRuleNumberField
                      control={control}
                      name="maxListingCount"
                      label={t("pricingRules.editor.cards.maxListings")}
                      step={1}
                      placeholder={t("pricingRules.editor.noLimit")}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">{t("pricingRules.editor.cards.trendTitle")}</p>
                  <p className="text-xs text-foreground/70">{t("pricingRules.editor.cards.trendHint")}</p>
                  <div className="flex flex-wrap items-end gap-4">
                    <Controller
                      control={control}
                      name="trendDays"
                      render={({ field }) => (
                        <ResponsiveSegmented
                          label={t("pricingRules.editor.cards.trendDays")}
                          items={PRICING_RULE_TREND_DAYS.map((days) => ({
                            key: String(days),
                            label: t(`pricingRules.trendDays.${days}`),
                          }))}
                          value={String(field.value)}
                          onChange={(value) => field.onChange(Number(value))}
                        />
                      )}
                    />
                    <PricingRuleNumberField
                      control={control}
                      name="minTrendPercent"
                      allowsNegative
                      label={t("pricingRules.editor.cards.minTrend")}
                      step={1}
                      placeholder={t("pricingRules.editor.noLimit")}
                    />
                    <PricingRuleNumberField
                      control={control}
                      name="maxTrendPercent"
                      allowsNegative
                      label={t("pricingRules.editor.cards.maxTrend")}
                      step={1}
                      placeholder={t("pricingRules.editor.noLimit")}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </PricingRuleStep>
  );
}
