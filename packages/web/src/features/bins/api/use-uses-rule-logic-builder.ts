import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { SORTING_RULES_BUILDER_FLAG } from "@/lib/constants/bins";

export function useUsesRuleLogicBuilder(): boolean {
  const usesRuleBuilder = useFeatureFlag(SORTING_RULES_BUILDER_FLAG);
  const isMobile = useIsMobile();
  return usesRuleBuilder && !isMobile;
}
