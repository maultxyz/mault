import { withoutRuleFieldDeprecation, type FieldMeta } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useRuleFieldDeprecation(fieldDefinitions: FieldMeta[]): FieldMeta[] {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const isEnabled = billing.data?.featureFlags?.deprecatedRuleFields === true;
  return useMemo(
    () => (isEnabled ? fieldDefinitions : withoutRuleFieldDeprecation(fieldDefinitions)),
    [fieldDefinitions, isEnabled],
  );
}
