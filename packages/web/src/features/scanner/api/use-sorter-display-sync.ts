import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  useScanElapsedMs,
  useScannedCards,
} from "@/features/scanner/api/use-scanned-cards";
import { useSerial } from "@/features/scanner/api/use-serial";
import { useSorterIdleCommandLink } from "@/features/scanner/api/use-sorter-idle-command-link";
import {
  createSorterDisplayUpdater,
  sendSorterDisplayStats,
  sorterDisplayStats,
  supportsSorterDisplay,
} from "@magic-vault/shared";
import { useEffect, useMemo } from "react";

export function useSorterDisplaySync() {
  const isEnabled = useFeatureFlag("sorterStatusDisplay");
  const { isConnected, firmwareVersion } = useSerial();
  const link = useSorterIdleCommandLink();
  const { sessionScanCount } = useScannedCards();
  const elapsedMs = useScanElapsedMs();
  const sendsStats = isEnabled && isConnected && supportsSorterDisplay(firmwareVersion);

  const updater = useMemo(
    () =>
      sendsStats
        ? createSorterDisplayUpdater((stats) =>
            sendSorterDisplayStats(link, firmwareVersion, stats),
          )
        : null,
    [sendsStats, link, firmwareVersion],
  );

  useEffect(() => () => updater?.forget(), [updater]);

  useEffect(() => {
    updater?.update(sorterDisplayStats(sessionScanCount, elapsedMs));
  }, [updater, sessionScanCount, elapsedMs]);
}
