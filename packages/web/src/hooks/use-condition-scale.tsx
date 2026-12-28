import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import type {
  ConditionGrades,
  ConditionScaleProviderProps,
} from "@/lib/interfaces/condition-grades";
import {
  cardmarketConditionsOfUsCondition,
  conditionFieldsOfActivityValue,
  conditionFieldsOfGrade,
  conditionGradeOf,
  conditionGradeOptions,
  DEFAULT_CONDITION_SCALE,
  isCardCondition,
  isCardmarketCondition,
  toConditionScale,
  type CollectionCsvParseOptions,
  type ConditionScale,
} from "@magic-vault/shared";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useQuery } from "@tanstack/react-query";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

const ConditionScaleContext = createContext<ConditionScale>(DEFAULT_CONDITION_SCALE);

export function ConditionScaleProvider({ value, children }: ConditionScaleProviderProps) {
  return <ConditionScaleContext.Provider value={value}>{children}</ConditionScaleContext.Provider>;
}

export function OrgConditionScaleProvider({ children }: { children: ReactNode }) {
  const { activeOrg } = useOrg();
  const { data } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  return (
    <ConditionScaleProvider value={toConditionScale(data?.conditionScale)}>{children}</ConditionScaleProvider>
  );
}

export function useConditionScale(): ConditionScale {
  return useContext(ConditionScaleContext);
}

export function useConditionScaleQuery(): { conditionScale?: "cardmarket" } {
  const scale = useConditionScale();
  return useMemo(() => (scale === "cardmarket" ? { conditionScale: scale } : {}), [scale]);
}

export function useCollectionCsvParseOptions(): CollectionCsvParseOptions {
  const scale = useConditionScale();
  const acceptsCardmarketConditions = useFeatureFlag("cardmarketConditions");
  return useMemo(
    () => ({ cardmarketConditions: acceptsCardmarketConditions, conditionScale: scale }),
    [acceptsCardmarketConditions, scale],
  );
}

export function useConditionGrades(): ConditionGrades {
  const scale = useConditionScale();
  const { t } = useTranslation("cards");
  return useMemo(() => {
    const labelOfGrade = (grade: string) => {
      if (scale === "cardmarket" && isCardmarketCondition(grade)) return t(`condition.cardmarketNames.${grade}`);
      if (scale === "tcgplayer" && isCardCondition(grade)) return t(`condition.names.${grade}`);
      return grade;
    };
    return {
      scale,
      choices: conditionGradeOptions(scale).map((option) => ({
        value: option.value,
        label: labelOfGrade(option.value),
        fields: { condition: option.condition, cardmarketCondition: option.cardmarketCondition },
      })),
      gradeOf: (copy) => conditionGradeOf(copy, scale),
      labelOf: (copy) => labelOfGrade(conditionGradeOf(copy, scale)),
      labelOfGrade,
      labelOfUsCondition: (condition) =>
        scale === "cardmarket"
          ? cardmarketConditionsOfUsCondition(condition).map(labelOfGrade).join(", ")
          : labelOfGrade(condition),
      fieldsOfGrade: (grade) => conditionFieldsOfGrade(grade, scale),
      facetOptions: (facets) => {
        const counts = new Map(
          ((scale === "cardmarket" ? facets?.cardmarketConditions : facets?.conditions) ?? []).map(
            ({ key, count }) => [key, count],
          ),
        );
        return conditionGradeOptions(scale)
          .filter((option) => counts.has(option.value))
          .map((option) => ({ key: option.value, label: labelOfGrade(option.value), count: counts.get(option.value) }));
      },
      activityLabel: (value) => {
        const fields = conditionFieldsOfActivityValue(value);
        return fields ? labelOfGrade(conditionGradeOf(fields, scale)) : value;
      },
    };
  }, [scale, t]);
}
