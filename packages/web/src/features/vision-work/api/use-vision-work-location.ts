import { useBilling } from "@/features/billing/api/use-billing";
import {
  DEFAULT_VISION_WORK_LOCATIONS,
  type VisionWorkKind,
  type VisionWorkLocation,
} from "@magic-vault/shared";

export function useVisionWorkLocation(kind: VisionWorkKind): VisionWorkLocation {
  const { billing } = useBilling();
  return (billing?.visionWork ?? DEFAULT_VISION_WORK_LOCATIONS)[kind];
}
