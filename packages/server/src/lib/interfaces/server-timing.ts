export interface ServerTimingEntry {
  name: string;
  durationMs: number;
}

export interface ServerTiming {
  measure: <T>(name: string, run: () => Promise<T> | T) => Promise<T>;
  header: () => string;
  totalMs: () => number;
}
