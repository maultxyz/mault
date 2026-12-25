import { useQuery } from "@tanstack/react-query";
import { useMobileAccountToolsEnabled } from "@/features/org/api/use-mobile-account-tools-enabled";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useCsvExportTemplatesEnabled(): boolean {
  const hasAccountTools = useMobileAccountToolsEnabled();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return hasAccountTools && billing.data?.featureFlags?.customCsvExports === true;
}
