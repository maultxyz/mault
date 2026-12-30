import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  conditionGradesFor,
  toConditionScale,
  type CollectionCsvParseOptions,
  type ConditionGrades,
  type ConditionScale,
} from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useActiveOrgId } from "@/hooks/use-org";

export function useCardmarketConditionsEnabled(): boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return billing.data?.featureFlags?.cardmarketConditions === true;
}

export function useConditionScale(): ConditionScale {
  const { data } = useQuery(orgSettingsQueryOptions(useActiveOrgId()));
  return toConditionScale(data?.conditionScale);
}

export function useConditionGrades(): ConditionGrades {
  const scale = useConditionScale();
  const { t } = useTranslation();
  return useMemo(
    () =>
      conditionGradesFor(scale, {
        tcgplayer: (condition) => t(`cardDetail.conditions.${condition}`),
        cardmarket: (condition) => t(`cardDetail.cardmarketConditions.${condition}`),
      }),
    [scale, t],
  );
}

export function useCollectionCsvParseOptions(): CollectionCsvParseOptions {
  const scale = useConditionScale();
  const acceptsCardmarketConditions = useCardmarketConditionsEnabled();
  return useMemo(
    () => ({ cardmarketConditions: acceptsCardmarketConditions, conditionScale: scale }),
    [acceptsCardmarketConditions, scale],
  );
}
