import type { MobileSetupStep } from "@magic-vault/shared";
import { IconAlbum, IconCamera, IconScan, IconSparkles } from "@tabler/icons-react";
import type { ComponentType } from "react";

export const MOBILE_SETUP_STEP_ICONS: Record<MobileSetupStep, ComponentType<{ className?: string }>> = {
  welcome: IconSparkles,
  collection: IconAlbum,
  camera: IconCamera,
  done: IconScan,
};
