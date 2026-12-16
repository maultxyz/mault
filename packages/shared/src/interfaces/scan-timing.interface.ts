export type ScanTimingStage =
  | "plan"
  | "feed"
  | "documentScanner"
  | "cardLanding"
  | "captureAndSettle"
  | "decode"
  | "detectCorners"
  | "detectAndDewarp"
  | "dewarpAndEncode"
  | "identify"
  | "embedding"
  | "imageSearch"
  | "ocrAndTextSearch"
  | "pauseOrRefresh"
  | "readControl"
  | "foilNudge"
  | "route"
  | "persist";

export type ScanTimingOrigin =
  | "feed-request"
  | "pipelined-feed-confirmed"
  | "browser-capture";
export type ScanTimingSource = "host" | "browser";

export interface ScanTimingSpan {
  stage: ScanTimingStage;
  startMs: number;
  durationMs: number;
  outcome: "ok" | "failed";
}

export interface ScanTimingMetadata {
  scanId?: string;
  binNumber?: number;
  matched?: boolean;
  attempts?: number;
  prefetched?: boolean;
}

export interface ScanTimingRecord extends ScanTimingMetadata {
  traceId: string;
  sessionId: string;
  source: ScanTimingSource;
  origin: ScanTimingOrigin;
  startedAt: number;
  recordedAt: number;
  outcome: string;
  totalMs: number;
  sortedAtMs: number | null;
  pendingStages: ScanTimingStage[];
  spans: ScanTimingSpan[];
  truncated: boolean;
}

export interface ScanTimingState {
  enabled: boolean;
  records: ScanTimingRecord[];
  limit: number;
  droppedRecords: number;
}

export interface ScanTimingStatistics {
  count: number;
  average: number;
  median: number;
  p95: number;
  maximum: number;
}

export interface ScanTimingStageSummary extends ScanTimingStatistics {
  stage: ScanTimingStage;
  calls: number;
}
