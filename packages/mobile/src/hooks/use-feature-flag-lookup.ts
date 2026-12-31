import type { FeatureFlagKey } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useFeatureFlagLookup(): (key: FeatureFlagKey) => boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const featureFlags = billing.data?.featureFlags;
  return useCallback((key) => featureFlags?.[key] === true, [featureFlags]);
}
