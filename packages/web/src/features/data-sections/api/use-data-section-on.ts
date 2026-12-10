import { useBilling } from "@/features/billing/api/use-billing";
import { isDataSectionOn, type DataSectionKey } from "@magic-vault/shared";

export function useDataSectionOn(key: DataSectionKey): boolean {
  const { billing } = useBilling();
  return isDataSectionOn(billing?.dataSections, key);
}
