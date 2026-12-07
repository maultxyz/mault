import { intakeLotsQueryOptions } from "@/features/business/api/business";
import { useSecondaryRequestsEnabled } from "@/lib/initial-load-context";
import { INTAKE_HISTORY_PAGE } from "@/lib/constants/business";
import { useQuery } from "@tanstack/react-query";

export function useHasIntakeHistory(orgId: string | undefined, enabled: boolean): boolean {
  const areSecondaryRequestsEnabled = useSecondaryRequestsEnabled();
  const { data } = useQuery({
    ...intakeLotsQueryOptions(orgId, INTAKE_HISTORY_PAGE),
    enabled: !!orgId && enabled && areSecondaryRequestsEnabled,
  });
  return (data?.total ?? 0) > 0;
}
