import { useBilling } from "@/features/billing/api/use-billing";
import { useOrg } from "@/features/companies/api/use-organization";
import { featureFlagsWithoutBillingQueryOptions } from "@/features/feature-flags/api/feature-flags";
import type { FeatureFlagKey } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";

export function useFeatureFlag(key: FeatureFlagKey): boolean {
  const { billing } = useBilling();
  const { activeOrg } = useOrg();
  const { data: flagsWithoutBilling } = useQuery(
    featureFlagsWithoutBillingQueryOptions(activeOrg?.id),
  );
  return (billing?.featureFlags ?? flagsWithoutBilling)?.[key] === true;
}
