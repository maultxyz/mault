import type {
  ScanActivitySummary,
  StationScanActivity,
  TimedStationScanActivity,
} from "@/lib/interfaces/discord-presence";
import { useSyncExternalStore } from "react";

let activities: ReadonlyMap<string, TimedStationScanActivity> = new Map();
const listeners = new Set<() => void>();

export function setStationScanActivity(stationId: string, activity: StationScanActivity | null): void {
  const next = new Map(activities);
  if (activity) {
    const runningSince = activity.isRunning
      ? (activities.get(stationId)?.runningSince ?? Date.now())
      : null;
    next.set(stationId, { ...activity, runningSince });
  } else {
    next.delete(stationId);
  }
  activities = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getActivities() {
  return activities;
}

export function useStationScanActivities(): ReadonlyMap<string, TimedStationScanActivity> {
  return useSyncExternalStore(subscribe, getActivities);
}

export function summarizeScanActivity(
  stationActivities: Iterable<TimedStationScanActivity>,
): ScanActivitySummary {
  const all = [...stationActivities];
  const running = all.filter((activity) => activity.runningSince !== null);
  const gameNames = new Set(running.map((activity) => activity.gameName));
  return {
    runningSince: running.length > 0 ? Math.min(...running.map((activity) => activity.runningSince!)) : null,
    cardsScanned: all.reduce((total, activity) => total + activity.cardsScanned, 0),
    gameName: gameNames.size === 1 ? [...gameNames][0] : null,
  };
}
