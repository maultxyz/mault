import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { OtherSideField } from "@/features/cards/components/other-side-field";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguagePrintingCheck } from "@/features/cards/api/use-language-printing-check";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useConditionGrades } from "@/hooks/use-condition-scale";
import { REVIEW_GRID_NO_SELECTION_VALUE } from "@/lib/constants/card-grid";
import type { ReviewGridAttributeFieldsProps } from "@/lib/interfaces/cards";
import {
  CARD_LANGUAGES,
  cardFoilTypeOptions,
  cardStampLabelKeys,
  cardStampOptionsFor,
  isCardLanguage,
} from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function ReviewGridAttributeFields({
  card,
  attributes,
  onChange,
}: ReviewGridAttributeFieldsProps) {
  const { t } = useTranslation("cards");
  const conditionGrades = useConditionGrades();
  const foilSelectId = useId();
  const stampSelectId = useId();
  const conditionSelectId = useId();
  const languageSelectId = useId();
  const languageErrorId = useId();
  const { chooseLanguage, unavailableLanguage } = useLanguagePrintingCheck({
    collectionGuid: card.collectionGuid,
    scanId: card.scanId,
    onLanguageAvailable: (language) => onChange({ ...attributes, language }),
  });
  const foilOptions = cardFoilTypeOptions(
    [t("foil")],
    card.card,
    attributes.foilType,
  );
  const areYugiohEditionsEnabled = useFeatureFlag("yugiohEditions");
  const areTokenBacksEnabled = useFeatureFlag("tokenBackChoices");
  const stampOptions = cardStampOptionsFor(
    card.card,
    attributes.stamp,
    areYugiohEditionsEnabled,
    areTokenBacksEnabled,
  );
  const stampLabelKeys = cardStampLabelKeys(card.card);
  const stampLabel = t(stampLabelKeys.label);
  const stampNoneLabel = t(stampLabelKeys.none);
  const languageOptions: string[] = isCardLanguage(attributes.language)
    ? [...CARD_LANGUAGES]
    : [attributes.language, ...CARD_LANGUAGES];

  return (
    <div className="grid grid-cols-2 gap-1.5">
      <div className="flex min-w-0 flex-col gap-1">
        <Label htmlFor={foilSelectId} className="text-2xs text-foreground/70">
          {t("foil")}
        </Label>
        <Select
          value={attributes.foilType ?? REVIEW_GRID_NO_SELECTION_VALUE}
          onValueChange={(value) =>
            onChange({
              ...attributes,
              foilType: !value || value === REVIEW_GRID_NO_SELECTION_VALUE ? null : value,
            })
          }
        >
          <SelectTrigger id={foilSelectId} className="w-full">
            <SelectValue>{attributes.foilType ?? t("foilNone")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={REVIEW_GRID_NO_SELECTION_VALUE}>{t("foilNone")}</SelectItem>
            {foilOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {stampOptions.length > 0 && (
        <div className="flex min-w-0 flex-col gap-1">
          <Label
            htmlFor={stampSelectId}
            className="text-2xs text-foreground/70"
          >
            {stampLabel}
          </Label>
          {areTokenBacksEnabled && card.card?.tokenBacks?.length ? (
            <OtherSideField
              id={stampSelectId}
              card={card.card}
              selectedSide={attributes.stamp}
              className="w-full"
              onChange={(stamp) => onChange({ ...attributes, stamp })}
            />
          ) : (
          <Select
            value={attributes.stamp ?? REVIEW_GRID_NO_SELECTION_VALUE}
            onValueChange={(value) =>
              onChange({
                ...attributes,
                stamp: !value || value === REVIEW_GRID_NO_SELECTION_VALUE ? null : value,
              })
            }
          >
            <SelectTrigger id={stampSelectId} className="w-full">
              <SelectValue>{attributes.stamp ?? stampNoneLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={REVIEW_GRID_NO_SELECTION_VALUE}>
                {stampNoneLabel}
              </SelectItem>
              {stampOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          )}
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <Label
          htmlFor={conditionSelectId}
          className="text-2xs text-foreground/70"
        >
          {t("condition.label")}
        </Label>
        <Select
          value={conditionGrades.gradeOf(attributes)}
          onValueChange={(value) => {
            const fields = value ? conditionGrades.fieldsOfGrade(value) : null;
            if (fields) onChange({ ...attributes, ...fields });
          }}
        >
          <SelectTrigger id={conditionSelectId} className="w-full">
            <SelectValue>{conditionGrades.labelOf(attributes)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {conditionGrades.choices.map((choice) => (
              <SelectItem key={choice.value} value={choice.value}>
                {choice.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <Label
          htmlFor={languageSelectId}
          className="text-2xs text-foreground/70"
        >
          {t("language")}
        </Label>
        <Select
          value={attributes.language}
          onValueChange={(value) => {
            if (value) void chooseLanguage(value);
          }}
        >
          <SelectTrigger
            id={languageSelectId}
            className="w-full"
            aria-invalid={unavailableLanguage != null}
            aria-describedby={unavailableLanguage ? languageErrorId : undefined}
          >
            <SelectValue>
              {LANGUAGE_LABELS[attributes.language] ?? attributes.language}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {languageOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {LANGUAGE_LABELS[option] ?? option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {unavailableLanguage && (
          <FieldError id={languageErrorId} className="text-2xs">
            {t("cardDetailPanel.languagePrintingUnavailable", {
              language: LANGUAGE_LABELS[unavailableLanguage] ?? unavailableLanguage,
            })}
          </FieldError>
        )}
      </div>
    </div>
  );
}
