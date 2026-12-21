import { BUILD_STEP_IMAGE_ALT_KEYS } from "@/lib/constants/build";
import { BUILD_STEP_SMALL_IMAGES } from "@/lib/constants/build-step-images";
import type { GuidePhoto } from "@/lib/interfaces/guide";
import type { TFunction } from "i18next";

export function buildStepPhotos(
  images: readonly string[],
  t: TFunction<"build">,
): GuidePhoto[] {
  return images.map((src) => {
    const smallImage = BUILD_STEP_SMALL_IMAGES[src];
    const altKey = BUILD_STEP_IMAGE_ALT_KEYS[src];
    return {
      src,
      thumbnailSrc: smallImage?.src ?? src,
      width: smallImage?.width,
      height: smallImage?.height,
      alt: altKey ? t(altKey) : t("imageAlt.stepPhoto"),
    };
  });
}
