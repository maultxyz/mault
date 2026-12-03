import type { MOBILE_SETUP_STEPS } from "../constants/mobile-setup.constant";

export type MobileSetupStep = (typeof MOBILE_SETUP_STEPS)[number];

export interface MobileSetupStepsInput {
  hasCollectionAtStart: boolean;
}

export interface MobileSetupAutoStartInput {
  isEnabled: boolean;
  hasCompletedSetup: boolean;
  organizationCardCount: number | null;
}
