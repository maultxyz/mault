import { createUnmatchedRateTracker } from "@magic-vault/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ScanFeedEntry } from "@/lib/interfaces/scanner";

export function useUnmatchedRateWarning(feed: ScanFeedEntry[], isEnabled: boolean) {
  const [tracker] = useState(createUnmatchedRateTracker);
  const lastRecordedScanIdRef = useRef(feed[0]?.scanId);
  const [isWarningShown, setIsWarningShown] = useState(false);

  useEffect(() => {
    const lastRecordedIndex = feed.findIndex((entry) => entry.scanId === lastRecordedScanIdRef.current);
    const newEntries = lastRecordedIndex === -1 ? feed.slice(0, 1) : feed.slice(0, lastRecordedIndex);
    if (newEntries.length === 0) return;
    lastRecordedScanIdRef.current = newEntries[0].scanId;
    if (!isEnabled) return;
    for (const entry of newEntries.toReversed()) {
      if (tracker.record(entry.card !== null)) setIsWarningShown(true);
    }
  }, [feed, isEnabled, tracker]);

  const dismissWarning = useCallback(() => setIsWarningShown(false), []);
  return { isWarningShown: isEnabled && isWarningShown, dismissWarning };
}
