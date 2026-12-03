import type { MobileSetupStep } from "@magic-vault/shared";
import type { IconName } from "@/lib/interfaces/ui";

export const SETUP_GUIDE_PATH = "/setup-guide";

export const SETUP_GUIDE_STEP_ICONS: Record<MobileSetupStep, IconName> = {
  welcome: "sparkles",
  collection: "collections",
  camera: "camera",
  done: "scan",
};
