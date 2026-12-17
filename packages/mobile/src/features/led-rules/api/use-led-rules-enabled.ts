import { useQuery } from "@tanstack/react-query";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useLedRulesEnabled(): boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return billing.data?.featureFlags?.ledRules === true;
}

export function useSoundAndLightRulesEnabled(): boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return billing.data?.featureFlags?.ledRules === true && billing.data.featureFlags.soundAndLightRules === true;
}

export function useLedRulesTransferEnabled(): boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return billing.data?.featureFlags?.ledRules === true && billing.data.featureFlags.ledRulesTransfer === true;
}
