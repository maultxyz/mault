import { useEffect } from "react";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useVisionWorkLocation } from "@/features/vision-work/api/use-vision-work-location";
import { setDesktopVisionFeatures } from "@/features/scanner/lib/desktop-vision";

export function DesktopFeatureSync() {
  const isNativeInferenceEnabled = useFeatureFlag("desktopNativeInference");
  const isLocalOcrFlagOn = useFeatureFlag("desktopLocalOcr");
  const ocrWorkLocation = useVisionWorkLocation("ocr");
  const isLocalOcrEnabled = isLocalOcrFlagOn || ocrWorkLocation === "client";
  const isCloseToTrayEnabled = useFeatureFlag("desktopCloseToTray");

  useEffect(() => {
    setDesktopVisionFeatures({
      nativeInference: isNativeInferenceEnabled,
      localOcr: isLocalOcrEnabled,
    });
  }, [isNativeInferenceEnabled, isLocalOcrEnabled]);

  useEffect(() => {
    window.maultDesktop?.setCloseToTray?.(isCloseToTrayEnabled);
  }, [isCloseToTrayEnabled]);

  return null;
}
