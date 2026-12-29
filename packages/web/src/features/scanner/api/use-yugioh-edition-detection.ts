import { detectsYugiohEditions } from "@magic-vault/shared";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";

export function useYugiohEditionDetection(): boolean {
  return detectsYugiohEditions({
    yugiohEditions: useFeatureFlag("yugiohEditions"),
    yugiohEditionDetection: useFeatureFlag("yugiohEditionDetection"),
  });
}
