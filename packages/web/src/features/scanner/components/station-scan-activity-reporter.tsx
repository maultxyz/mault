import { useCollections } from "@/features/collections/api/use-collections";
import { usePiScanMode } from "@/features/scanner/api/use-pi-scan-mode";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useStation } from "@/features/scanner/api/use-stations";
import { getPiScanState, subscribePiScan } from "@/features/scanner/lib/pi-scan-store";
import { setStationScanActivity } from "@/features/scanner/lib/station-scan-activity-store";
import { useEffect, useSyncExternalStore } from "react";

export function StationScanActivityReporter() {
  const { station, isActive } = useStation();
  const { linkedPi } = usePiScanMode();
  const piState = useSyncExternalStore(subscribePiScan, getPiScanState);
  const { isTimerActive, sessionScanCount } = useScannedCards();
  const { activeCollection, collections } = useCollections();
  const showsPiSession = !!linkedPi && isActive;
  const collection = showsPiSession
    ? collections.find(({ guid }) => guid === piState.collectionGuid)
    : activeCollection;
  const gameName = collection?.game?.name ?? null;
  const isRunning = showsPiSession ? piState.phase === "running" : isTimerActive;
  const cardsScanned = showsPiSession ? piState.cardsScanned : sessionScanCount;

  useEffect(() => {
    setStationScanActivity(station.id, { isRunning, cardsScanned, gameName });
  }, [station.id, isRunning, cardsScanned, gameName]);

  useEffect(() => () => setStationScanActivity(station.id, null), [station.id]);

  return null;
}
