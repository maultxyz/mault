import type { Pool, PoolClient } from "pg";

export type PoolConnectCallback = (
  error: Error | undefined,
  client: PoolClient | undefined,
  release: (error?: Error | boolean) => void,
) => void;

export interface WaitSummary {
  count: number;
  failedCount: number;
  p95Ms: number;
  maxMs: number;
}

export interface WaitRecorder {
  recordWait: (waitMs: number) => void;
  recordFailure: () => void;
  takeSummary: () => WaitSummary;
}

export interface MeasuredPool {
  name: string;
  pool: Pool;
  waits: WaitRecorder;
}
