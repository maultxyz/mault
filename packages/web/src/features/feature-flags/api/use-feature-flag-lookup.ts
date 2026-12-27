import { billingQueryOptions } from "@/features/billing/api/billing";
import { useOrg } from "@/features/companies/api/use-organization";
import { featureFlagsWithoutBillingQueryOptions } from "@/features/feature-flags/api/feature-flags";
import type { FeatureFlagKey } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

export function useFeatureFlagLookup(): (key: FeatureFlagKey) => boolean {
  const { activeOrg } = useOrg();
  const { data: billingFlags } = useQuery({
    ...billingQueryOptions(activeOrg?.id),
    select: (billing) => billing?.featureFlags,
  });
  const { data: flagsWithoutBilling } = useQuery(featureFlagsWithoutBillingQueryOptions(activeOrg?.id));
  return useCallback(
    (key) => (billingFlags ?? flagsWithoutBilling)?.[key] === true,
    [billingFlags, flagsWithoutBilling],
  );
}
