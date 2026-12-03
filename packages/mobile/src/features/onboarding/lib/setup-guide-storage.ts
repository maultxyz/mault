import { SETUP_GUIDE_COMPLETED_KEY } from "@/lib/constants/storage-keys";
import { readKv, writeKv } from "@/lib/storage/kv";

export function hasCompletedSetupGuide(): boolean {
  return readKv(SETUP_GUIDE_COMPLETED_KEY) === "true";
}

export function markSetupGuideCompleted(): void {
  writeKv(SETUP_GUIDE_COMPLETED_KEY, "true");
}
