import { isDataSectionOn, type DataSectionKey } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useDataSectionOn(key: DataSectionKey): boolean {
  const dataSections = useQuery(billingQueryOptions(useActiveOrgId())).data?.dataSections;
  return isDataSectionOn(dataSections, key);
}
