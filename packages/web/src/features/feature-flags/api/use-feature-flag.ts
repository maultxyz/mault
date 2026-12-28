import { billingQueryOptions } from "@/features/billing/api/billing";
import { useOrg } from "@/features/companies/api/use-organization";
import { featureFlagsWithoutBillingQueryOptions } from "@/features/feature-flags/api/feature-flags";
import type { FeatureFlagKey } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";

export function useFeatureFlag(key: FeatureFlagKey): boolean {
  const { activeOrg } = useOrg();
  const { data: isEnabledByBilling } = useQuery({
    ...billingQueryOptions(activeOrg?.id),
    select: (billing) =>
      billing?.featureFlags ? billing.featureFlags[key] === true : undefined,
  });
  const { data: isEnabledWithoutBilling } = useQuery({
    ...featureFlagsWithoutBillingQueryOptions(activeOrg?.id),
    select: (flags) => flags?.[key] === true,
  });
  return isEnabledByBilling ?? isEnabledWithoutBilling ?? false;
}
