import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import type {
  ConditionScaleProviderProps,
  ConditionScaleQueryParams,
  OrgConditionScaleProviderProps,
} from "@/lib/interfaces/condition-grades";
import {
  conditionGradesFor,
  DEFAULT_CONDITION_SCALE,
  toConditionScale,
  type CollectionCsvParseOptions,
  type ConditionGrades,
  type ConditionScale,
} from "@magic-vault/shared";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useQuery } from "@tanstack/react-query";
import { createContext, useContext, useMemo } from "react";
import { useTranslation } from "react-i18next";

const ConditionScaleContext = createContext<ConditionScale>(DEFAULT_CONDITION_SCALE);

export function ConditionScaleProvider({ value, children }: ConditionScaleProviderProps) {
  return <ConditionScaleContext.Provider value={value}>{children}</ConditionScaleContext.Provider>;
}

export function OrgConditionScaleProvider({ children }: OrgConditionScaleProviderProps) {
  const { activeOrg } = useOrg();
  const { data } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  return (
    <ConditionScaleProvider value={toConditionScale(data?.conditionScale)}>{children}</ConditionScaleProvider>
  );
}

export function useConditionScale(): ConditionScale {
  return useContext(ConditionScaleContext);
}

export function useConditionScaleQuery(): ConditionScaleQueryParams {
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
  return useMemo(
    () =>
      conditionGradesFor(scale, {
        tcgplayer: (condition) => t(`condition.names.${condition}`),
        cardmarket: (condition) => t(`condition.cardmarketNames.${condition}`),
      }),
    [scale, t],
  );
}
