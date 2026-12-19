import { useEffect, useMemo, useSyncExternalStore } from "react";
import { CORNER_DETECTOR_MODEL, MILO_MODEL } from "@magic-vault/shared";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { prepareBrowserCardTextReading } from "@/features/scanner/lib/browser-ocr";
import { desktopReadsCardText } from "@/features/scanner/lib/desktop-vision";
import { getModelDownloads, subscribeModelDownloads } from "@/features/scanner/lib/model-fetch";
import { prefetchBrowserVisionModels } from "@/features/scanner/lib/onnx-runtime";
import { scanModelDownloadStatuses } from "@/features/scanner/lib/scan-model-downloads";
import type { VisionModelDownloadStatus } from "@/lib/interfaces/scanner";

export function usePrefetchScanModels(isScanning: boolean): void {
  const isEnabled = useFeatureFlag("scanModelDownloadStatus");

  useEffect(() => {
    if (!isEnabled || !isScanning) return;
    prefetchBrowserVisionModels([CORNER_DETECTOR_MODEL, MILO_MODEL]);
    if (!desktopReadsCardText()) prepareBrowserCardTextReading();
  }, [isEnabled, isScanning]);
}

export function useScanModelDownloads(): VisionModelDownloadStatus[] {
  const isEnabled = useFeatureFlag("scanModelDownloadStatus");
  const downloads = useSyncExternalStore(subscribeModelDownloads, getModelDownloads);
  return useMemo(
    () => (isEnabled ? scanModelDownloadStatuses(downloads) : []),
    [isEnabled, downloads],
  );
}
