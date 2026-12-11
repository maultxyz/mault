import { useEffect } from "react";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { setDesktopVisionFeatures } from "@/features/scanner/lib/desktop-vision";

export function DesktopFeatureSync() {
  const isNativeInferenceEnabled = useFeatureFlag("desktopNativeInference");
  const isLocalOcrEnabled = useFeatureFlag("desktopLocalOcr");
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
