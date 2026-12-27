import { useBusinessStages } from "@/features/business/api/use-business-stages";
import { BUSINESS_CATALOGS_VIEW } from "@/lib/constants/business";

export function useCanOpenShopCatalogs(): boolean {
  return useBusinessStages().some(({ views }) => views.includes(BUSINESS_CATALOGS_VIEW));
}
