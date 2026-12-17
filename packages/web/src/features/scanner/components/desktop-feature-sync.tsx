import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";
import { subscribeLocalVisionFallback } from "@/features/scanner/lib/local-vision-recovery";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useVisionWorkLocation } from "@/features/vision-work/api/use-vision-work-location";
import { setBrowserCardTextReading } from "@/features/scanner/lib/browser-ocr";
import { setDesktopVisionFeatures } from "@/features/scanner/lib/desktop-vision";
import { useIsMobile } from "@/hooks/use-is-mobile";

export function DesktopFeatureSync() {
  const isMobile = useIsMobile();
  const isNativeInferenceEnabled = useFeatureFlag("desktopNativeInference");
  const isLocalOcrFlagOn = useFeatureFlag("desktopLocalOcr");
  const ocrWorkLocation = useVisionWorkLocation("ocr");
  const isLocalOcrEnabled = isLocalOcrFlagOn || ocrWorkLocation === "client";
  const isBrowserOcrEnabled = ocrWorkLocation === "client" && !isMobile;
  const isCloseToTrayEnabled = useFeatureFlag("desktopCloseToTray");
  const { t } = useTranslation("common");

  useEffect(
    () =>
      subscribeLocalVisionFallback(({ kind, isPermanent }) => {
        toast.warning(
          t(`localVision.${kind}.${isPermanent ? "stopped" : "paused"}`),
        );
      }),
    [t],
  );

  useEffect(() => {
    setDesktopVisionFeatures({
      nativeInference: isNativeInferenceEnabled,
      localOcr: isLocalOcrEnabled,
    });
  }, [isNativeInferenceEnabled, isLocalOcrEnabled]);

  useEffect(() => {
    setBrowserCardTextReading(isBrowserOcrEnabled);
  }, [isBrowserOcrEnabled]);

  useEffect(() => {
    window.maultDesktop?.setCloseToTray?.(isCloseToTrayEnabled);
  }, [isCloseToTrayEnabled]);

  return null;
}
