import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";

export function useLookingForPageEnabled(): boolean {
  const isListEnabled = useFeatureFlag("lookingForList");
  const isPageEnabled = useFeatureFlag("lookingForPage");
  return isListEnabled && isPageEnabled;
}
