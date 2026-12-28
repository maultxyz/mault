import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { PhonePricingOptions } from "@/lib/interfaces/business";

export function useOffersPhonePricing({ onDesktop }: PhonePricingOptions): boolean {
  const isMobile = useIsMobile();
  const isPhonePricingEnabled = useFeatureFlag("mobilePricing");
  return isMobile ? isPhonePricingEnabled : onDesktop;
}
