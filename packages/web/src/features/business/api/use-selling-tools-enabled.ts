import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";

export function useSellingToolsEnabled(): boolean {
  const isMobile = useIsMobile();
  const isPhoneFlagOn = useFeatureFlag("mobileSellingTools");
  return !isMobile || isPhoneFlagOn;
}
