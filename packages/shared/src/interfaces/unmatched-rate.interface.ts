export interface UnmatchedRateTracker {
  record: (matched: boolean, now?: number) => boolean;
}
