import { useBilling } from "@/features/billing/api/use-billing";
import type { FeatureFlagKey } from "@magic-vault/shared";

export function useFeatureFlag(key: FeatureFlagKey): boolean {
  const { billing } = useBilling();
  return billing?.featureFlags?.[key] === true;
}
