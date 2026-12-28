export interface StationScanActivity {
  isRunning: boolean;
  cardsScanned: number;
  gameName: string | null;
}

export interface TimedStationScanActivity extends StationScanActivity {
  runningSince: number | null;
}

export interface ScanActivitySummary {
  runningSince: number | null;
  cardsScanned: number;
  gameName: string | null;
}
