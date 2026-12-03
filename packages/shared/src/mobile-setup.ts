import { MOBILE_SETUP_STEPS } from "./constants/mobile-setup.constant";
import type {
  MobileSetupAutoStartInput,
  MobileSetupStep,
  MobileSetupStepsInput,
} from "./interfaces/mobile-setup.interface";

export function planMobileSetupSteps({ hasCollectionAtStart }: MobileSetupStepsInput): MobileSetupStep[] {
  return MOBILE_SETUP_STEPS.filter((step) => step !== "collection" || !hasCollectionAtStart);
}

export function shouldAutoStartMobileSetup({
  isEnabled,
  hasCompletedSetup,
  organizationCardCount,
}: MobileSetupAutoStartInput): boolean {
  return isEnabled && !hasCompletedSetup && organizationCardCount === 0;
}
