import { useEffect, useRef, useState } from "react";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { SORTER_LED_PREVIEW_DEBOUNCE_MS } from "@/lib/constants/calibration";

export function useSorterLedPreview(brightness: number, isEnabled: boolean) {
  const { canControlLeds, applyLeds } = useSorter();
  const isPreviewing = isEnabled && canControlLeds;
  const [isPreviewFailing, setIsPreviewFailing] = useState(false);

  useEffect(() => {
    if (!isPreviewing) return;
    let isCurrent = true;
    const timer = setTimeout(() => {
      void applyLeds({ isOn: true, brightness }, () => isCurrent).then((applied) => {
        if (isCurrent) setIsPreviewFailing(!applied);
      });
    }, SORTER_LED_PREVIEW_DEBOUNCE_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [isPreviewing, brightness, applyLeds]);

  const turnOffAfterPreview = useRef(() => {});
  turnOffAfterPreview.current = () => {
    if (isPreviewing) void applyLeds({ isOn: false, brightness });
  };
  useEffect(() => () => turnOffAfterPreview.current(), []);

  return { canPreview: canControlLeds, isPreviewFailing: isPreviewing && isPreviewFailing };
}
