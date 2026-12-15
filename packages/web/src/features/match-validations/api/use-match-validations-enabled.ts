import { useDataSectionOn } from "@/features/data-sections/api/use-data-section-on";
import { MATCH_VALIDATIONS_ENABLED } from "@/lib/constants/match-validations";

export function useMatchValidationsEnabled(): boolean {
  return useDataSectionOn("matchValidation") && MATCH_VALIDATIONS_ENABLED;
}
